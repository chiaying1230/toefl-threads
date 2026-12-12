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
      const base=db.collectionGroup('events').where('receivedAt','>=',Timestamp.fromMillis(from)).where('receivedAt','<',Timestamp.fromMillis(until));
      // Project only metadata for direct tool events. Only hub/open needs its
      // small destination payload; never read free-text learning event bodies.
      const directTools=['pr97','readplus','where-they-sit','zhuyin','quickdo','kj','caption','toefu'];
      const [direct,opens]=await Promise.all([
        base.where('tool','in',directTools).select('uid','tool','kind','receivedAt').limit(limit).get(),
        base.where('tool','==','hub').where('kind','==','open').select('uid','tool','kind','receivedAt','payload').limit(limit).get()
      ]);
      if(direct.size+opens.size>=limit)return Array(limit).fill(null);
      return [...direct.docs,...opens.docs].flatMap(doc=>{
        const p=doc.ref.path.split('/');
        if(p.length!==4||p[0]!=='hubUsers'||p[2]!=='events')return [];
        const d=doc.data();
        return [{owner:p[1],uid:d.uid,tool:d.tool,kind:d.kind,receivedAt:d.receivedAt?.toMillis(),payload:d.tool==='hub'&&d.kind==='open'?d.payload:undefined}];
      });
    }
  };
}
