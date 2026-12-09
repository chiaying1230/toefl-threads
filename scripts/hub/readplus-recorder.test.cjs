const {test}=require('node:test');const assert=require('node:assert/strict');
const {createReadplusRecorder}=require('../../hub/readplus-recorder.js');
function fixture(){
  const local=new Map(),sent=[];let uid='alice',clock=0,n=0,failAt=-1;
  const storage={get length(){return local.size;},key:i=>[...local.keys()][i],getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)};
  const f={sent,local,storage,setUid:v=>uid=v,setClock:v=>clock=v,failAt:v=>failAt=v,create:()=>createReadplusRecorder({storage,userId:()=>uid,randomUUID:()=>`run-${++n}`,now:()=>clock,enqueue:(tool,kind,runId,payload)=>{if(sent.length===failAt)throw Error('quota');sent.push({tool,kind,runId,payload:JSON.parse(JSON.stringify(payload))});return{saved:true};}})};
  f.recorder=f.create();return f;
}
const session=()=>({startedAt:new Date(0).toISOString(),cls:'test',sid:'same',trail:[],events:[],regress:[],cp:[],boss:[],dwell:[0],done:false});
test('a long session retains every sample, with bounded chunks, instead of cutting off at 24,000',()=>{
  const f=fixture(),s=session();f.recorder.begin(s);
  s.trail=Array.from({length:30000},(_,i)=>[i*66,0,.3,.5]);s.events=[{type:'answer',answer:'測試'}];s.done=true;
  f.recorder.capture(s,true);
  const trace=f.sent.filter(x=>x.kind==='trace'&&x.payload.stream==='trail');
  assert.deepEqual(trace.flatMap(x=>x.payload.items),s.trail);
  assert.equal(f.sent.at(-1).payload.counts.trail,30000);assert.equal(f.sent.at(-1).kind,'result');
  for(const x of f.sent)assert.ok(new TextEncoder().encode(JSON.stringify(x.payload)).length<=48000);
  const count=f.sent.length;f.recorder.capture(s,true);assert.equal(f.sent.length,count);
});
test('each run gets a unique ID, including repeated class and student codes',()=>{
  const f=fixture(),s=session();const a=f.recorder.begin(s);f.recorder.finish(s);const b=f.recorder.begin(s);assert.notEqual(a,b);
});
test('samples are durable locally on every publish but uploaded only at checkpoints',()=>{
  const f=fixture(),s=session();f.recorder.begin(s);s.trail.push([100,0,.1,.2]);f.setClock(1000);f.recorder.capture(s);
  assert.equal(f.sent.length,1);assert.equal(f.local.size,1);
  f.setClock(10001);f.recorder.capture(s);assert.equal(f.local.size,0);assert.equal(f.sent.filter(x=>x.kind==='trace').length,1);
});
test('crash recovery replays only the logged-in account and preserves unsent data',()=>{
  const f=fixture(),s=session();f.recorder.begin(s);s.trail.push([100,0,.1,.2]);f.setClock(1000);f.recorder.capture(s);
  f.setUid('bob');f.create().recover();assert.equal(f.local.size,1);assert.equal(f.sent.length,1);
  f.setUid('alice');f.create().recover();assert.equal(f.local.size,0);assert.deepEqual(f.sent.find(x=>x.kind==='trace').payload.items,s.trail);
});
test('a partially failed enqueue resumes from the last durable offset',()=>{
  const f=fixture(),s=session();f.recorder.begin(s);s.trail=Array.from({length:1000},(_,i)=>[i,0,.3,.5]);f.failAt(2);
  assert.throws(()=>f.recorder.capture(s,true),/quota/);assert.equal(f.local.size,1);
  f.failAt(-1);f.create().recover();
  const traces=f.sent.filter(x=>x.kind==='trace');assert.deepEqual(traces.flatMap(x=>x.payload.items),s.trail);assert.equal(f.local.size,0);
});
test('account changes cannot assign an existing session to the next person',()=>{
  const f=fixture(),s=session();f.recorder.begin(s);f.setUid('bob');s.trail.push([10,0,.1,.1]);assert.throws(()=>f.recorder.capture(s,true),/帳號/);assert.equal(f.sent.length,1);
});
