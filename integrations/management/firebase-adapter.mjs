// Server only. Dependencies are pinned by scripts/quiz/package-lock.json.
import {createRequire} from 'node:module';
import {parseFilter,buildWeek} from './analytics.mjs';
import {createManagementHandler} from './handler.mjs';
const sdk=createRequire(new URL('../../scripts/quiz/package.json',import.meta.url));

export function administrator(identity,adminUid,adminEmail){
  return !!adminUid && !!adminEmail && identity.uid===adminUid &&
    identity.email_verified===true && identity.email===adminEmail &&
    identity.hubAdmin===true && identity.firebase?.sign_in_provider==='google.com';
}
export function createVerifier(auth,check,appId,uid,email){
  if(!appId||!uid||!email)throw Error('private configuration required');
  return async request=>{
    const token=/^Bearer ([^\s]+)$/.exec(request.headers.get('Authorization')||'')?.[1];
    const ac=request.headers.get('X-Firebase-AppCheck');
    if(!token||!ac||token.length>12000||ac.length>12000)throw Error('unauthorized');
    const [identity,app]=await Promise.all([auth.verifyIdToken(token,true),check.verifyToken(ac,{consume:true})]);
    if(app.alreadyConsumed!==false||app.appId!==appId)throw Error('unauthorized');
    return {uid:identity.uid,admin:administrator(identity,uid,email)};
  };
}
export function managementApi(app,config=process.env){
  const {TOEFU_ADMIN_UID:uid,TOEFU_ADMIN_EMAIL:email,TOEFU_APP_ID:appId}=config;
  const db=sdk('firebase-admin/firestore').getFirestore(app);
  const verify=createVerifier(sdk('firebase-admin/auth').getAuth(app),sdk('firebase-admin/app-check').getAppCheck(app),appId,uid,email);
  return createManagementHandler({
    allowedAdmins:[uid],verify,
    async reserve(_uid,now){
      const ref=db.doc('managementLimits/reports');
      return db.runTransaction(async tx=>{
        const recent=((await tx.get(ref)).data()?.times||[]).filter(t=>now-t<60000);
        if(recent.length>=6)return false;
        tx.set(ref,{times:[...recent,now]});return true;
      });
    },
    async audit(entry){await db.collection('managementAudit').add({...entry,time:Date.now()});},
    async loadWeek(from){return (await db.doc('managementWeeks/'+from).get()).data();}
  });
}

export async function withCurrentConsent(db,rows){
  if(rows.length>10000)throw new RangeError('source limit');
  const candidates=rows.filter(r=>r.consentVersion===2 && r.owner===r.uid &&
    typeof r.owner==='string' && r.owner.length>0 && !r.owner.includes('/') &&
    Number.isSafeInteger(r.receivedAt));
  const owners=[...new Set(candidates.map(r=>r.owner))];
  const accepted=new Map();
  for(let offset=0;offset<owners.length;offset+=100){
    const refs=owners.slice(offset,offset+100).map(uid=>db.collection('hubUsers').doc(uid));
    const snapshots=await db.getAll(...refs,{fieldMask:['consentVersion','consentedAt']});
    for(const snapshot of snapshots){
      const data=snapshot.data();
      if(data?.consentVersion!==2)continue;
      const since=data.consentedAt?.toMillis();
      if(Number.isSafeInteger(since)&&since>0)accepted.set(snapshot.id,since);
    }
  }
  // Exclude records from an earlier consent period after withdrawal and re-enrolment.
  return candidates.filter(r=>accepted.has(r.owner)&&r.receivedAt>=accepted.get(r.owner));
}

// Run once after closing a complete week, with a separate scheduled worker.
// create() refuses to replace a frozen report. Review before releasing via trusted operator.
export async function stageWeek(app,input){
  const {getFirestore,Timestamp}=sdk('firebase-admin/firestore');
  const db=getFirestore(app),filter=parseFilter(input);
  const ref=db.doc('managementWeeks/'+filter.from);
  if((await ref.get()).exists)throw Error('week already frozen');
  const source={
    async listEvents({from,until},limit){
      const base=db.collectionGroup('events').where('receivedAt','>=',Timestamp.fromMillis(from)).where('receivedAt','<',Timestamp.fromMillis(until));
      // Project only metadata for direct tool events. Only hub/open needs its
      // small destination payload; never read free-text learning event bodies.
      const directTools=['pr97','readplus','where-they-sit','zhuyin','quickdo','kj','caption','toefu'];
      const [direct,opens]=await Promise.all([
        base.where('tool','in',directTools).select('uid','tool','kind','consentVersion','receivedAt').limit(limit).get(),
        base.where('tool','==','hub').where('kind','==','open').select('uid','tool','kind','consentVersion','receivedAt','payload').limit(limit).get()
      ]);
      if(direct.size+opens.size>=limit)return Array(limit).fill(null);
      return [...direct.docs,...opens.docs].flatMap(doc=>{
        const p=doc.ref.path.split('/');
        if(p.length!==4||p[0]!=='hubUsers'||p[2]!=='events')return [];
        const d=doc.data();
        return [{owner:p[1],uid:d.uid,consentVersion:d.consentVersion,tool:d.tool,kind:d.kind,receivedAt:d.receivedAt?.toMillis(),payload:d.tool==='hub'&&d.kind==='open'?d.payload:undefined}];
      });
    }
  };
  const rows=await withCurrentConsent(db,await source.listEvents(filter,10001));
  await ref.create({...buildWeek(rows,filter),released:false,csvApproved:false});
}
