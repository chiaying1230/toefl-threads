const {test}=require('node:test');const assert=require('node:assert/strict');
const {createHubPrivateStore}=require('../../hub/private-store.js');
function storage(){const m=new Map();return {get length(){return m.size;},key:i=>[...m.keys()][i],getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
const tick=()=>new Promise(r=>setImmediate(r));
test('a blank QuickDo workspace never reads legacy keys and stays with the original UID',async()=>{
 const s=storage();s.setItem('quickdo-tasks',JSON.stringify([{text:'private old record'}]));
 const alice=createHubPrivateStore({storage:s,uid:'alice'}),bob=createHubPrivateStore({storage:s,uid:'bob'});
 assert.deepEqual(await alice.get('tasks',[]),[]);await alice.set('tasks',[{text:'new'}]);
 assert.deepEqual(await bob.get('tasks',[]),[]);assert.deepEqual(await alice.get('tasks',[]),[{text:'new'}]);
});
test('offline edits remain durable and a later flush uses the original base revision',async()=>{
 const s=storage(),errors=[];let online=false,cloud={revision:3,data:'[]'};
 const remote={read:async()=>cloud,write:async(k,rev,data)=>{if(!online)throw Error('offline');assert.equal(rev,3);cloud={revision:4,data};return 4;}};
 const a=createHubPrivateStore({storage:s,uid:'alice',remote,onError:e=>errors.push(e.message)});
 await a.get('tasks',[]);await a.set('tasks',[1]);await tick();assert.equal(a.export().tasks.dirty,true);
 online=true;await a.flush();assert.equal(a.export().tasks.dirty,false);assert.deepEqual(JSON.parse(cloud.data),[1]);assert.deepEqual(errors,['offline']);
});
test('edits made during an acknowledged write are sent next without losing the new value',async()=>{
 let release;const wait=new Promise(r=>release=r),sent=[];
 const a=createHubPrivateStore({storage:storage(),uid:'alice',remote:{read:async()=>null,write:async(k,rev,data)=>{sent.push({rev,data});if(sent.length===1)await wait;return rev+1;}}});
 await a.set('tasks',[1]);await a.set('tasks',[1,2]);release();for(let i=0;i<5;i++)await tick();
 assert.deepEqual(sent,[{rev:0,data:'[1]'},{rev:1,data:'[1,2]'}]);assert.equal(a.export().tasks.dirty,false);
});
test('a cloud conflict preserves local changes and reports the failure',async()=>{
 const errors=[],s=storage();const a=createHubPrivateStore({storage:s,uid:'alice',remote:{read:async()=>null,write:async()=>{throw Error('conflict');}},onError:e=>errors.push(e.message)});
 await a.set('memo',{text:'keep me'});await tick();assert.equal(a.export().memo.dirty,true);assert.deepEqual(await a.get('memo',{}),{text:'keep me'});assert.ok(errors.includes('conflict'));
});
test('a delayed cloud read cannot overwrite an edit made on the device',async()=>{
 let done;const remote={read:()=>new Promise(r=>done=r),write:async()=>{throw Error('offline');}};
 const a=createHubPrivateStore({storage:storage(),uid:'alice',remote});const pending=a.get('tasks',[]);await a.set('tasks',[2]);done({revision:7,data:'[1]'});
 assert.deepEqual(await pending,[2]);assert.equal(a.export().tasks.dirty,true);
});
test('loading the cloud version retains a complete local conflict backup before clearing the cache',async()=>{
 const s=storage(),a=createHubPrivateStore({storage:s,uid:'alice'});await a.set('tasks',[{text:'unsent'}]);await a.set('memo',{text:'keep'});
 a.resetToCloud();assert.deepEqual(await a.get('tasks',[]),[]);const backup=Object.values(a.export())[0];
 assert.deepEqual(JSON.parse(JSON.parse(backup.data).tasks.data),[{text:'unsent'}]);
 const b=createHubPrivateStore({storage:s,uid:'bob'});assert.deepEqual(b.export(),{});
});
test('a failed backup never discards pending edits',async()=>{
 const s=storage(),a=createHubPrivateStore({storage:s,uid:'alice'});await a.set('tasks',[1]);s.setItem=()=>{throw Error('quota');};
 assert.throws(()=>a.resetToCloud());assert.deepEqual(await a.get('tasks',[]),[1]);
});
