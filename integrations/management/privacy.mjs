// Privileged library only. No HTTP endpoints, destructive adapters or production switches.
export function subject(identity,now){
  const age=now-identity?.auth_time*1000;
  if(!identity?.uid||typeof identity.uid!=='string'||identity.uid.length>128||identity.uid.includes('/')||!Number.isSafeInteger(identity.auth_time)||
    identity.firebase?.sign_in_provider!=='google.com'||identity.email_verified!==true||
    !Number.isSafeInteger(age)||age<0||age>300000)throw Error('recent Google verification required');
  return identity.uid;
}
const pick=(obj,fields)=>Object.fromEntries(fields.filter(k=>Object.hasOwn(obj,k)).map(k=>[k,obj[k]]));
export async function firestorePortion(db,uid){
  const root=db.collection('hubUsers').doc(uid);
  const output={};
  const single=async(ref,fields)=>{
    const entry=(db.getAll?(await db.getAll(ref,{fieldMask:fields}))[0]:await ref.get()).data();
    if(entry)output[ref.parent.id]=pick(entry,fields);
  };
  await single(root,['consentedAt','consentVersion']);
  // Fields persisted by js/store.js. Deliberately omit unknown fields in this user-writable document.
  await single(db.collection('users').doc(uid),['liked','bookmarked','words','profile','prefs','following','daily','settings','stats','badges','reposted','updatedAt']);
  await single(db.collection('profiles').doc(uid),['name','handle','bio','target','avatar','photo','updatedAt']);
  await single(db.collection('pushTokens').doc(uid),['prefs','tz','updatedAt']);
  const list=async(query,fields,owner=false)=>{
    const snap=await query.select(...fields,...(owner?['uid']:[])).limit(1001).get();
    if(snap.size>1000)throw Error('offline review required');
    return snap.docs.map(doc=>{
      const row=doc.data();
      if(owner&&row.uid!==uid)throw Error('ownership mismatch');
      return pick(row,fields);
    });
  };
  output.events=(await list(root.collection('events'),['tool','kind','clientAt','receivedAt','consentVersion','schemaVersion','runId','payload'],true)).map(({payload,...meta})=>{
    // Never include arbitrary free text, classroom names or secrets from event blobs.
    let parsed;
    try{parsed=JSON.parse(payload)}catch{}
    const learning={};
    if(parsed&&typeof parsed==='object'){
      for(const field of ['score','total','correct','durationMs','page','level','completed']){
        const v=parsed[field];
        if(typeof v==='boolean'||Number.isSafeInteger(v)&&v>=0)learning[field]=v;
      }
      if(meta.tool==='hub'&&['toefu','pr97','readplus','where-they-sit','zhuyin','quickdo','kj','caption'].includes(parsed.tool))learning.destination=parsed.tool;
    }
    return {...meta,learning};
  });
  output.workspaces=await list(root.collection('workspaces'),['tool','key','data','updatedAt']);
  output.preferences=await list(root.collection('preferences'),['fav','saved','recent','pin','updatedAt']);
  for(const collection of ['posts','comments','likes','reposts','reports']){
    const fields=['createdAt','postId','coll'];
    if(collection==='reports')fields.push('kind','reason');
    if(collection==='posts')fields.push('quoteOf');
    if(['posts','comments'].includes(collection))fields.push('text');
    output[collection]=await list(db.collection(collection).where('uid','==',uid),fields,true);
  }
  return output;
}

// Run within the trusted D1 worker, never accept an HTTP-supplied owner.
// Project the matching member's own ideas in SQL. No room codes or other members leave D1.
export async function kjPortion(db,uid){
  async function query(sql,...params){
    const res=await db.prepare(sql).bind(...params).all();
    if(!res.success||res.results.length>1000)throw Error('KJ review required');
    return res.results;
  }
  const hosted=await query('SELECT created_at FROM kj_rooms WHERE owner_uid=? LIMIT 1001',uid);
  const activity=await query('SELECT created_at FROM kj_events WHERE actor_uid=? LIMIT 1001',uid);
  const rows=await query(`SELECT r.created_at, json_extract(m.value,'$.nickname') nickname,
    json_extract(m.value,'$.ideas') ideas FROM kj_rooms r,
    json_each(r.data,'$.groups') g, json_each(g.value,'$.members') m
    WHERE json_extract(m.value,'$.tokenHash')=? LIMIT 1001`,uid);
  const participation=rows.map(({created_at,nickname,ideas})=>({
    created_at,nickname,ideas:JSON.parse(ideas).map(i=>i.text).filter(t=>typeof t==='string')
  }));
  return {hosted,activity,participation};
}
export async function personalCopy(request,{verifyRecent,readFirestore,readKj,recheckIdentity}){
  if(request.method!=='POST'||request.body||new URL(request.url).search)throw Error('no identity parameters');
  const identity=await verifyRecent(request);
  const uid=subject(identity,Date.now());
  const [firestore,kj]=await Promise.all([readFirestore(uid),readKj(uid)]);
  if(!firestore||!kj)throw Error('source unavailable');
  if(subject(await recheckIdentity(request),Date.now())!==uid)throw Error('identity changed');
  const body=JSON.stringify({partial:true,issuedAt:new Date().toISOString(),account:pick(identity,['email','name']),firestore,kj,
    excludes:['unreviewed event payloads','reports containing other people','shared classroom work','anonymous activity','credentials','security limits','backups','device caches']});
  if(Buffer.byteLength(body)>5_000_000)throw Error('offline review required');
  return new Response(body,{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
    'Content-Disposition':'attachment; filename="toefu-partial.json"','X-Content-Type-Options':'nosniff'}});
}

// Sandbox state machine only. No real account or database mutation methods are bound.
// The job repository must isolate by UID and serialize runs across workers.
export async function rehearseRemoval(request,{verifyRecent,jobs,steps}){
  const uid=subject(await verifyRecent(request),Date.now());
  if(!uid.startsWith('fixture-')||jobs.environment!=='isolated'||request.method!=='POST'||
    new URL(request.url).search||await request.text()!=='模擬刪除整個帳號')throw Error('simulation only');
  return jobs.exclusive(uid,async job=>{
    const sequence=['reviewSharedAndRetention','freezeWritesAndSignIn','revokeSessions','purgePrivate',
      'purgeKj','checkAllSources','removeIdentity','verifyRemoval'];
    if(!Number.isInteger(job.next)||job.next<0||job.next>sequence.length)throw Error('bad checkpoint');
    for(let i=job.next;i<sequence.length;i++){
      const name=sequence[i];
      let ok=false;
      try{ok=await steps[name](uid)===true;}catch{}
      if(!ok){
        await job.save(i);
        return {simulation:true,state:i===0?'review':'stopped',step:name,done:i};
      }
      await job.save(i+1);
    }
    return {simulation:true,state:'simulated',done:sequence.length};
  });
}
