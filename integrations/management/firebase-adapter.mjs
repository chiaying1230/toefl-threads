// Server-only. Run on an authorized Node backend with ADC; never copy keys into Pages.
import {getAuth} from 'firebase-admin/auth';
import {getAppCheck} from 'firebase-admin/app-check';
import {getFirestore,Timestamp} from 'firebase-admin/firestore';
export function firebaseAdapter(app, expectedAppId) {
  if(!expectedAppId)throw Error('expected Firebase app ID required');
  const auth=getAuth(app),check=getAppCheck(app),db=getFirestore(app);
  return {
    async verify(request){
      const token=/^Bearer ([^\s]+)$/.exec(request.headers.get('Authorization')||'')?.[1];
      const ac=request.headers.get('X-Firebase-AppCheck');
      if(!token||!ac||token.length>12000||ac.length>12000)throw Error('unauthorized');
      const [identity,appIdentity]=await Promise.all([auth.verifyIdToken(token,true),check.verifyToken(ac,{consume:true})]);
      if(appIdentity.alreadyConsumed || appIdentity.appId!==expectedAppId || identity.firebase?.sign_in_provider!=='google.com')throw Error('unauthorized');
      return {uid:identity.uid,admin:identity.hubAdmin===true};
    },
    async listEvents({from,until},limit){
      const snap=await db.collectionGroup('events').where('receivedAt','>=',Timestamp.fromMillis(from)).where('receivedAt','<',Timestamp.fromMillis(until)).limit(limit).get();
      // Do not return a deceptively complete report if the query cap is reached.
      if(snap.size>=limit)return Array(limit).fill(null);
      return snap.docs.flatMap(doc=>{
        const p=doc.ref.path.split('/');
        if(p.length!==4||p[0]!=='hubUsers'||p[2]!=='events')return [];
        const d=doc.data();
        return [{owner:p[1],uid:d.uid,tool:d.tool,kind:d.kind,receivedAt:d.receivedAt?.toMillis(),payload:d.tool==='hub'&&d.kind==='open'?d.payload:undefined}];
      });
    }
  };
}
