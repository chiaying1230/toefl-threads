import {test}from'node:test';import assert from'node:assert/strict';import {DatabaseSync}from'node:sqlite';import{readFileSync}from'node:fs';
import{createKjHandler,verifyConsent}from'../server/kj-handler.mjs';
function fixture(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('../drizzle/0000_kj_rooms.sql',import.meta.url),'utf8'));
 const db={prepare(sql){const query={args:[],bind(...args){this.args=args;return this;},async first(){return sqlite.prepare(sql).get(...this.args)||null;},async run(){const r=sqlite.prepare(sql).run(...this.args);return{meta:{changes:Number(r.changes)}};}};return query;},async batch(items){sqlite.exec('BEGIN');try{const results=[];for(const i of items)results.push(await i.run());sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 const handler=createKjHandler({verify:async r=>{const uid=r.headers.get('X-Test-Uid');if(!uid)throw Error();return{uid};},consent:async()=>{}});
 return{sqlite,async call(uid,path,data){const r=await handler(new Request('https://api.test/api/kj/'+path,{method:data?'POST':'GET',headers:{Origin:'https://toefu.app','Content-Type':'application/json',...(uid?{'X-Test-Uid':uid}:{})},...(data?{body:JSON.stringify(data)}:{})}),{DB:db});return{status:r.status,body:await r.json()};}};
}
test('rooms are bound to verified UIDs; knowing another client token cannot grant the host role',async()=>{
 const f=fixture();assert.equal((await f.call(null,'rooms',{question:'測試題目',groupCount:1})).status,401);
 const made=await f.call('teacher','rooms',{question:'測試題目',groupCount:1});assert.equal(made.status,201);const code=made.body.code;
 assert.equal((await f.call('stranger','state?code='+code)).status,403);
 const host=await f.call('teacher','state?code='+code);assert.equal(host.body.role,'host');
 const joined=await f.call('student','join',{code,groupId:host.body.groups[0].id,nickname:'測試同學'});assert.equal(joined.status,201);
 assert.equal((await f.call('student','action',{code,action:'start',token:made.body.token})).status,400);
 assert.equal((await f.call('teacher','state?code='+code)).body.phase,'lobby');
 assert.equal((await f.call('student','export?code='+code)).status,403);
 assert.equal((await f.call('teacher','action',{code,action:'start'})).status,200);
 assert.equal((await f.call('stranger','join',{code,groupId:host.body.groups[0].id,nickname:'後來者'})).status,409);
 assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM kj_events').get().n,3);
 assert.equal((await f.call('teacher','activity')).body,null);
});
test('private drafts and sorting remain hidden until the group reaches discussion',async()=>{
 const f=fixture(),made=await f.call('host','rooms',{question:'我們可以怎麼做？',groupCount:1}),code=made.body.code;
 const host=await f.call('host','state?code='+code),groupId=host.body.groups[0].id;
 for(const uid of['a','b'])await f.call(uid,'join',{code,groupId,nickname:uid});
 await f.call('host','action',{code,action:'start'});
 const ideas=Array.from({length:5},(_,i)=>({id:'x'+i,text:'測試想法'+i}));
 await f.call('a','action',{code,action:'submitIdeas',data:{ideas}});
 let b=await f.call('b','state?code='+code);assert.equal(b.body.group.cards,undefined);assert.equal(b.body.me.ideas.length,0);
 const teacher=await f.call('host','state?code='+code);assert.equal(teacher.body.groups[0].cards,undefined);
 await f.call('b','action',{code,action:'submitIdeas',data:{ideas}});b=await f.call('b','state?code='+code);assert.equal(b.body.group.phase,'sorting');assert.equal(b.body.group.cards.length,10);assert.equal(b.body.group.members.some(m=>'tokenHash'in m),false);
 assert.equal((await f.call('host','export?code='+code)).status,409);
});
test('missing or old consent cannot authorize the new classroom service',async()=>{
 const original=globalThis.fetch;try{
  const req=new Request('https://api.test',{headers:{Authorization:'Bearer test','X-Firebase-AppCheck':'test'}});
  for(const body of [{},{fields:{consentVersion:{integerValue:'1'}}}]){globalThis.fetch=async()=>Response.json(body);await assert.rejects(verifyConsent(req,'alice'));}
  globalThis.fetch=async()=>Response.json({fields:{consentVersion:{integerValue:'2'}}});await verifyConsent(req,'alice');
 }finally{globalThis.fetch=original;}
});
