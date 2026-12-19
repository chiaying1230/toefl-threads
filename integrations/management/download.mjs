// Backend factory only. No deployment or deletion routes. Requires private, authenticated
// D1 integration and durable quotas before it can be constructed.
import {personalCopy,firestorePortion,subject} from './privacy.mjs';
const origin='https://toefu.app';
export function createDownload({auth,appCheck,appId,db,loadKj,reserve}){
  if(!appId||!auth?.verifyIdToken||!appCheck?.verifyToken||!db?.collection||
     typeof loadKj!=='function'||typeof reserve!=='function')throw Error('not configured');
  const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
  const cors={...headers,'Access-Control-Allow-Origin':origin};
  const deny=status=>Response.json({error:status===401?'recent sign-in required':'export unavailable'},{status,headers:cors});
  return async request=>{
    if(request.headers.get('Origin')!==origin)return new Response(null,{status:403,headers});
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,
      'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Authorization, X-Firebase-AppCheck'}});
    if(request.method!=='POST')return deny(405);
    if(request.body||new URL(request.url).search)return deny(400);
    const token=/^Bearer ([^\s]+)$/.exec(request.headers.get('Authorization')||'')?.[1];
    const check=request.headers.get('X-Firebase-AppCheck');
    if(!token||!check||token.length>12000||check.length>12000)return deny(401);
    let identity,uid;
    try{
      const [verified,application]=await Promise.all([auth.verifyIdToken(token,true),appCheck.verifyToken(check,{consume:true})]);
      if(application.appId!==appId||application.alreadyConsumed!==false)return deny(401);
      uid=subject(verified,Date.now());identity=verified;
    }catch{return deny(401)}
    try{
      if(await reserve(uid,Date.now())!==true)return deny(429);
      const file=await personalCopy(request,{
        verifyRecent:async()=>identity,
        recheckIdentity:()=>auth.verifyIdToken(token,true),
        readFirestore:id=>firestorePortion(db,id),
        readKj:async id=>{
          const data=await loadKj(id);
          if(!data||!['hosted','activity','participation'].every(k=>Array.isArray(data[k])&&data[k].length<=1000))throw Error();
          const time=r=>{if(!Number.isSafeInteger(r.created_at))throw Error();return {created_at:r.created_at}};
          return {hosted:data.hosted.map(time),activity:data.activity.map(time),
            participation:data.participation.map(r=>{
              if(typeof r.nickname!=='string'||!Array.isArray(r.ideas)||!r.ideas.every(x=>typeof x==='string'))throw Error();
              return {...time(r),nickname:r.nickname,ideas:r.ideas};
            })};
        }
      });
      file.headers.set('Access-Control-Allow-Origin',origin);file.headers.set('Vary','Origin');return file;
    }catch{return deny(503)}
  };
}

// Shared by all instances. Keep this private and expire quota documents via TTL.
export function reserveDownload(db){
  return async(uid,now)=>db.runTransaction(async tx=>{
    const ref=db.collection('privateExportLimits').doc(uid);
    const prior=(await tx.get(ref)).data();
    if(prior&&(!Number.isSafeInteger(prior.last)||now-prior.last<300000))return false;
    tx.set(ref,{last:now,expiresAt:new Date(now+86400000)});return true;
  });
}
