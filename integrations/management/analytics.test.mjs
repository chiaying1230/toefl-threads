import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFilter,summarize,toCsv,buildWeek} from './analytics.mjs';
import {createManagementHandler} from './handler.mjs';
const from='2026-11-30',to='2026-12-06',filter=parseFilter({from,to});
const start=Date.parse('2026-11-30T00:00:00+08:00');
const row=(uid,day=0,tool='pr97',kind='start',payload='')=>({owner:uid,uid,tool,kind,payload,receivedAt:start+day*86400000});
test('counts distinct accounts and multiple-day return, not event volume',()=>{
 const rows=Array.from({length:10},(_,i)=>row('u'+i));
 for(let i=0;i<5;i++)rows.push(row('u'+i,1),row('u'+i,1));
 const out=summarize(rows,filter);
 assert.equal(out.popularity[0].activeAccounts,10);assert.equal(out.popularity[0].returnRate,.5);
 assert.equal(out.csvRows[0].events,20);
});
test('rejects invalid dates, enum and ranges',()=>{
 for(const data of [{from:'2026-02-30',to},{from,to:'2027-01-01'},{from,to,tool:'=malicious'}])assert.throws(()=>parseFilter(data));
});
test('suppresses small groups, excludes forged UID and raw text',()=>{
 const rows=Array.from({length:5},(_,i)=>row('secret'+i,0,'hub','open','{"tool":"toefu","name":"private"}'));
 rows.push(row('small',0,'kj'),{...row('bad',0,'kj'),owner:'other'});
 const out=summarize(rows,filter),csv=toCsv(out.csvRows);
 assert.equal(out.popularity.length,1);assert.equal(out.popularity[0].returnRate,null);
 assert.match(csv,/toefu,open,5,5/);assert.doesNotMatch(csv,/secret|private|small/);
});
test('unauthorized and wrong origin never query',async()=>{
 let reads=0;
 const handler=createManagementHandler({allowedAdmins:['owner'],verify:async()=>({uid:'other',admin:true}),loadWeek:async()=>{reads++;return []}});
 const req=origin=>new Request('https://api.example/analytics',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({from,to})});
 assert.equal((await handler(req('https://toefu.app'))).status,403);
 assert.equal((await handler(req('https://evil.example'))).status,403);
 assert.equal(reads,0);
});
test('authorized output excludes payloads and rejects oversize',async()=>{
 const make=rows=>createManagementHandler({allowedAdmins:['owner'],verify:async()=>({uid:'owner',admin:true}),reserve:async()=>true,audit:async()=>{},loadWeek:async()=>({...buildWeek(rows,filter),released:true,csvApproved:true})});
 const req=()=>new Request('https://api.example/analytics',{method:'POST',headers:{Origin:'https://toefu.app','Content-Type':'application/json'},body:JSON.stringify({from,to,format:'csv'})});
 assert.throws(()=>buildWeek(Array(10001).fill(null),filter),RangeError);
 const response=await make(Array.from({length:5},(_,i)=>row('private'+i)))(req());
 assert.equal(response.status,200);assert.doesNotMatch(await response.text(),/private/);
});

test('reject shifted or incomplete windows',()=>assert.throws(()=>parseFilter({from:'2026-12-01',to:'2026-12-07'})));
test('round counts and cap one account contributions',()=>{
 const rows=Array.from({length:6},(_,i)=>row('u'+i));
 for(let i=0;i<100;i++)rows.push(row('u0'));
 const out=summarize(rows,filter);
 assert.equal(out.popularity[0].activeAccounts,5);
 assert.equal(out.csvRows[0].events,25);
});
