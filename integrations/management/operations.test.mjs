import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createVerifier,administrator} from './firebase-adapter.mjs';
import {parseFilter,buildWeek,selectWeek,toCsv} from './analytics.mjs';
import {createManagementHandler} from './handler.mjs';
import {personalCopy,kjPortion,rehearseRemoval,firestorePortion} from './privacy.mjs';

const owner={uid:'fixture-owner',email:'private@example.invalid',hubAdmin:true,email_verified:true,firebase:{sign_in_provider:'google.com'},auth_time:Math.floor(Date.now()/1000)};
const from='2026-11-30',to='2026-12-06',filter=parseFilter({from,to});
const request=(body={from,to})=>new Request('https://api.example.invalid/report',{method:'POST',headers:{Origin:'https://toefu.app','Content-Type':'application/json',Authorization:'Bearer mock','X-Firebase-AppCheck':'fixture'},body:JSON.stringify(body)});
const rows=[];
for(const [tool,start,end] of [['pr97',0,20],['kj',12,30],['caption',10,31]]){
  for(let i=start;i<end;i++){
    const uid='fixture-'+i;
    rows.push({uid,owner:uid,tool,kind:'open',receivedAt:filter.from,payload:'never show'});
  }
}
const published={...buildWeek(rows,filter),released:true,csvApproved:true};
const api=changes=>createManagementHandler({allowedAdmins:[owner.uid],verify:async()=>({uid:owner.uid,admin:true}),reserve:async()=>true,audit:async()=>{},loadWeek:async()=>published,...changes});

test('admin needs a verified Google account, exact UID, address and private claim',()=>{
  const ok=profile=>administrator(profile,owner.uid,owner.email);
  assert.equal(ok(owner),true);
  for(const diff of [{uid:'bad'},{email:'other@example.invalid'},{email_verified:false},{firebase:{}},{hubAdmin:false}])assert.equal(ok({...owner,...diff}),false);
});
test('reject missing configuration, replayed App Check, wrong app or revoked credentials',async()=>{
  const auth={verifyIdToken:async(t,r)=>{assert.equal(r,true);return owner}};
  const verify=(result,a=auth)=>createVerifier(a,{verifyToken:async(t,o)=>{assert.equal(o.consume,true);return result}},'app',owner.uid,owner.email);
  assert.throws(()=>createVerifier(auth,{},'app',owner.uid,''));
  const good={alreadyConsumed:false,appId:'app'};
  assert.equal((await verify(good)(request())).admin,true);
  for(const result of [{...good,alreadyConsumed:true},{...good,appId:'other'},{}])await assert.rejects(verify(result)(request()));
  await assert.rejects(verify(good,{verifyIdToken:async()=>{throw Error('revoked')}})(request()));
});
test('frozen dataset, small complements hidden, same event totals after filtering',()=>{
  const r=selectWeek({...published,extra:'private'},filter);
  assert.ok(r.pairs.some(p=>p.left==='kj'&&p.accounts===5));
  assert.ok(!r.pairs.some(p=>p.left==='caption'&&p.right==='kj'));
  assert.doesNotMatch(JSON.stringify(r),/fixture|private|never show/);
  assert.deepEqual(selectWeek(published,{...filter,tool:'kj'}).csvRows,r.csvRows.filter(x=>x.tool==='kj'));
  assert.throws(()=>selectWeek({...published,from:0},filter));
  assert.throws(()=>toCsv([{...r.csvRows[0],kind:'=malicious'}]));
});
test('server limits, origin, invalid input, audit failure and unpublished weeks fail closed',async()=>{
  for(const [c,code] of [[{reserve:async()=>false},429],[{audit:async()=>{throw Error()}},503],[{loadWeek:async()=>({...published,released:false})},403],[{verify:async()=>{throw Error()}},401]]){
    assert.equal((await api(c)(request())).status,code);
  }
  for(const body of [{from,to,uid:owner.uid},{from,to,tool:'x'.repeat(2049)}])assert.equal((await api()(request(body))).status,400);
  const handler=api({loadWeek:async()=>({...published,csvApproved:false})});
  assert.equal((await handler(request())).status,200);
  assert.equal((await handler(request({from,to,format:'csv'}))).status,403);
});
test('KJ real SQLite projection includes own cards, excludes peers, tokens and room keys',async()=>{
  const db=new DatabaseSync(':memory:');
  try{
    db.exec('CREATE TABLE kj_rooms(owner_uid TEXT, data TEXT, created_at INTEGER); CREATE TABLE kj_events(actor_uid TEXT,created_at INTEGER)');
    db.prepare('INSERT INTO kj_rooms VALUES(?,?,?)').run('peer',JSON.stringify({code:'hidden',groups:[{members:[
      {nickname:'mine',tokenHash:owner.uid,ideas:[{text:'my idea',id:'hidden'}]},
      {nickname:'peer',tokenHash:'peer',ideas:[{text:'hidden'}]}]}]}),1);
    db.prepare('INSERT INTO kj_events VALUES(?,?)').run(owner.uid,7);
    db.prepare('INSERT INTO kj_events VALUES(?,?)').run('peer',10);
    const d1={prepare:sql=>({bind:(...args)=>({all:()=>({success:true,results:db.prepare(sql).all(...args)})})})};
    const out=await kjPortion(d1,owner.uid);
    assert.deepEqual(out.participation[0].ideas,['my idea']);
    assert.equal(out.activity.length,1);assert.equal(out.activity[0].created_at,7);
    assert.doesNotMatch(JSON.stringify(out),/peer|hidden|fixture|tokenHash/);
  }finally{db.close()}
});
test('Firestore export omits push tokens and other authors',async()=>{
  let mismatch=false;
  const coll=id=>({id,doc:uid=>{
    assert.equal(uid,owner.uid);
    return {parent:{id},get:async()=>({data:()=>({tokens:['hidden'],bio:'mine'})}),collection:coll};
  },where:(field,op,uid)=>{assert.equal(uid,owner.uid);return coll(id)},select:()=>({limit:()=>({get:async()=>({size:1,docs:[{data:()=>({uid:mismatch?'other':owner.uid,text:'my post',authorUid:'hidden',payload:'hidden'})}]})})})});
  const db={collection:coll};
  const out=await firestorePortion(db,owner.uid);
  assert.equal(out.posts[0].text,'my post');
  assert.doesNotMatch(JSON.stringify(out),/hidden/);
  mismatch=true;await assert.rejects(firestorePortion(db,owner.uid));
});
const post=body=>new Request('https://example.invalid/private',{method:'POST',body});
test('download requires fresh owner, no identity input, no false success on missing source',async()=>{
  const opts={verifyRecent:async()=>owner,recheckIdentity:async()=>owner,readFirestore:async uid=>({user:uid}),readKj:async()=>({})};
  const res=await personalCopy(post(),opts);
  assert.equal(res.headers.get('Cache-Control'),'no-store');assert.equal((await res.json()).partial,true);
  await assert.rejects(personalCopy(post('other'),opts));
  await assert.rejects(personalCopy(post(),{...opts,readKj:async()=>null}));
  await assert.rejects(personalCopy(post(),{...opts,recheckIdentity:async()=>({...owner,uid:'switched'})}));
  await assert.rejects(personalCopy(post(),{...opts,verifyRecent:async()=>({...owner,auth_time:0})}));
});
test('rehearsal blocks shared data, pauses after a fault and resumes before identity removal',async()=>{
  let pass=false,fail=true,next=0;const calls=[];
  const steps=new Proxy({},{get:(_,name)=>async uid=>{
    assert.equal(uid,owner.uid);calls.push(name);
    if(name==='reviewSharedAndRetention')return pass;
    if(name==='purgeKj'&&fail)throw Error();
    return true;
  }});
  const opts={verifyRecent:async()=>owner,steps,jobs:{environment:'isolated',exclusive:async(uid,fn)=>fn({next,save:async n=>{next=n}})}};
  const run=(o=opts)=>rehearseRemoval(post('模擬刪除整個帳號'),o);
  await assert.rejects(run({...opts,verifyRecent:async()=>({...owner,uid:'real'})}));
  await assert.rejects(rehearseRemoval(post('DELETE'),opts));
  assert.equal((await run()).state,'review');assert.equal(calls.length,1);
  pass=true;assert.equal((await run()).state,'stopped');assert.ok(!calls.includes('removeIdentity'));
  fail=false;assert.equal((await run()).state,'simulated');await run();
  assert.equal(calls.filter(c=>c==='purgePrivate').length,1);
  assert.deepEqual(calls.slice(-3),['checkAllSources','removeIdentity','verifyRemoval']);
});

import {bindOwner} from './owner.mjs';
test('private operator command checks the specified verified Google identity, retains existing roles and never grants on check',async()=>{
 const conf={TOEFU_ADMIN_UID:owner.uid,TOEFU_ADMIN_EMAIL:owner.email};
 const record={uid:owner.uid,email:owner.email,emailVerified:true,providerData:[{providerId:'google.com',email:owner.email}],customClaims:{other:true}};
 let count=0;
 const auth={getUserByEmail:async()=>record,getUser:async()=>record,setCustomUserClaims:async(uid,claims)=>{count++;assert.equal(uid,owner.uid);record.customClaims=claims}};
 assert.equal(await bindOwner(auth,conf,'check'),'pending');
 await assert.rejects(bindOwner(auth,{...conf,TOEFU_ADMIN_UID:'other'},'grant'));
 await assert.rejects(bindOwner(auth,{...conf,TOEFU_ADMIN_EMAIL:'other@example.invalid'},'grant'));
 assert.equal(count,0);
 assert.equal(await bindOwner(auth,conf,'grant'),'verified');assert.equal(await bindOwner(auth,conf,'grant'),'verified');
 assert.deepEqual(record.customClaims,{other:true,hubAdmin:true});assert.equal(count,1);
});

import {withCurrentConsent} from './firebase-adapter.mjs';
test('staging excludes withdrawn, legacy and earlier consent periods before counting',async()=>{
  let reads=0;
  const db={collection:name=>{assert.equal(name,'hubUsers');return {doc:uid=>uid}},
    getAll:async(...args)=>{
      assert.deepEqual(args.pop(),{fieldMask:['consentVersion','consentedAt']});
      reads+=args.length;
      return args.map(id=>({id,data:()=>id==='withdrawn'?undefined:{
        consentVersion:id==='legacy'?1:2,consentedAt:{toMillis:()=>100}
      }}));
    }
  };
  const event=(uid,at,version=2)=>({uid,owner:uid,receivedAt:at,consentVersion:version});
  const current=event('active',101);
  const input=[event('withdrawn',102),event('legacy',101),event('active',99),current,
    event('older',101,1),{...current,uid:'forged'},event('bad/path',101)];
  assert.deepEqual(await withCurrentConsent(db,input),[current]);
  assert.equal(reads,3);
  await assert.rejects(withCurrentConsent(db,Array(10001).fill(current)));
  await assert.rejects(withCurrentConsent({...db,getAll:async()=>{throw Error()}},[current]));
});

import {createDownload,reserveDownload} from './download.mjs';
test('download uses only verified subject, consumes one App Check token and rechecks revocation',async()=>{
  const call=(extra={},params='')=>new Request('https://example.invalid/export'+params,{method:'POST',headers:{
    Origin:'https://toefu.app',Authorization:'Bearer mocked','X-Firebase-AppCheck':'fixture',...extra}});
  let reads=0,identities=0,checks=0;
  const coll=id=>({id,doc:uid=>{
    assert.equal(uid,owner.uid);
    return {parent:{id},get:async()=>({data:()=>({tokens:['secret'],bio:'mine'})}),collection:coll};
  },where:(_f,_op,uid)=>{assert.equal(uid,owner.uid);return coll(id)},select:()=>({limit:()=>({get:async()=>({size:0,docs:[]})})})});
  const config={
    db:{collection:coll},appId:'app',
    auth:{verifyIdToken:async(_,check)=>{assert.equal(check,true);identities++;return owner}},
    appCheck:{verifyToken:async(_,o)=>{assert.equal(o.consume,true);checks++;return {appId:'app',alreadyConsumed:false}}},
    reserve:async()=>true,
    loadKj:async uid=>{reads++;assert.equal(uid,owner.uid);return {hosted:[],activity:[],participation:[{created_at:10,nickname:'mine',tokenHash:'secret',ideas:['mine']}],private:'secret'}}
  };
  const run=createDownload(config);
  const good=await run(call());
  assert.equal(good.status,200);assert.equal(identities,2);assert.equal(checks,1);
  assert.equal(good.headers.get('Cache-Control'),'no-store');
  assert.doesNotMatch(await good.text(),/secret|tokenHash/);
  assert.equal((await run(call({},'?uid=other'))).status,400);
  assert.equal((await run(call({Origin:'https://elsewhere.invalid'}))).status,403);
  assert.equal((await run(call({Authorization:''}))).status,401);
  for(const [patch,status] of [[{auth:{verifyIdToken:async()=>({...owner,auth_time:0})}},401],
    [{appCheck:{verifyToken:async()=>({appId:'app',alreadyConsumed:true})}},401],
    [{reserve:async()=>false},429],[{reserve:async()=>{throw Error()}},503]]){
    assert.equal((await createDownload({...config,...patch})(call())).status,status);
  }
  assert.equal(reads,1);
  assert.equal((await createDownload({...config,loadKj:async()=>({})})(call())).status,503);
  let n=0;
  const recheck=createDownload({...config,auth:{verifyIdToken:async()=>{if(n++)throw Error('revoked');return owner}}});
  const response=await recheck(call());assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/mine|secret/);
});
test('download rate limit survives handler recreation and is isolated by account',async()=>{
  const state=new Map();
  const db={collection:key=>({doc:uid=>key+'/'+uid}),runTransaction:fn=>fn({
    get:async key=>({data:()=>state.get(key)}),set:(key,val)=>state.set(key,val)})};
  assert.equal(await reserveDownload(db)('first',1000),true);
  assert.equal(await reserveDownload(db)('first',300999),false);
  assert.equal(await reserveDownload(db)('second',2000),true);
  assert.equal(await reserveDownload(db)('first',301000),true);
});
