const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHubAccount}=require('../../hub/account.js');
const tick=()=>new Promise(r=>setImmediate(r));
async function settle(){for(let i=0;i<12;i++) await tick();}
function fixture({enabled=true,preview=false,uid='alice',consented=true}={}){
  const records=new Map(), local=new Map(), writes=[], reads=[], callbacks=[];
  if(consented) for(const id of ['alice','bob']) records.set('hubUsers/'+id,{consentVersion:1});
  const storage={get length(){return local.size;},key:i=>[...local.keys()][i]||null,getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)};
  const auth={currentUser:uid?{uid,displayName:uid}:null,setPersistence:async v=>{auth.persistence=v;},onAuthStateChanged:cb=>{callbacks.push(cb);queueMicrotask(()=>cb(auth.currentUser));},signInWithPopup:async()=>{},signInWithRedirect:async()=>{auth.redirected=true;},signOut:async()=>{auth.change(null);},change(id){auth.currentUser=id?{uid:id,displayName:id}:null;callbacks.forEach(cb=>cb(auth.currentUser));}};
  function pathRef(path){return {collection:n=>pathRef(path+'/'+n),doc:n=>pathRef(path+'/'+n),get:async()=>{reads.push(path);return {exists:records.has(path),data:()=>records.get(path)};},set:async data=>{writes.push({path,data,auth:auth.currentUser?.uid});if(f.beforeWrite) await f.beforeWrite(path,data);records.set(path,data);if(f.afterWrite) await f.afterWrite(path,data);}};}
  const firestore=()=>({collection:n=>pathRef(n)});firestore.FieldValue={serverTimestamp:()=>1234};
  const authFn=()=>auth;authFn.Auth={Persistence:{LOCAL:'local'}};authFn.GoogleAuthProvider=class{setCustomParameters(){}};
  const firebase={apps:[],initializeApp(){firebase.apps.push({});},auth:authFn,firestore};
  let count=0;
  const f={auth,storage,records,local,writes,reads,create(){return createHubAccount({firebase,storage,config:{collectionEnabled:enabled,consentVersion:1},preview,firebaseConfig:{projectId:'demo'},randomUUID:()=>`12345678-1234-1234-1234-${String(++count).padStart(12,'0')}`});}};
  f.client=f.create();return f;
}
test('the hub reuses LOCAL Firebase identity and does not write metadata just for signing in',async()=>{
  const f=fixture();await f.client.ready;await settle();
  assert.equal(f.auth.persistence,'local');assert.equal(f.client.getState().user.uid,'alice');assert.equal(f.client.getState().consented,true);assert.equal(f.writes.length,0);
});
test('local preview and release gate perform no collection or consent reads',async()=>{
  for(const options of [{preview:true},{enabled:false}]){
    const f=fixture(options);await f.client.ready;
    assert.equal((await f.client.record('pr97','start','run',{})).saved,false);
    assert.equal(f.writes.length,0);assert.equal(f.reads.length,0);
  }
});
test('a new account must consent before records can be queued',async()=>{
  const f=fixture({consented:false});await f.client.ready;await settle();
  await assert.rejects(f.client.record('pr97','start','run',{}));
  await f.client.consent();await f.client.record('pr97','start','run',{test:true});await settle();
  assert.equal(f.writes[0].path,'hubUsers/alice');assert.equal(f.writes[1].data.uid,'alice');
});
test('offline records stay with the original UID across account switches and browser reloads',async()=>{
  const f=fixture();await f.client.ready;await settle();f.beforeWrite=async()=>{throw Error('offline');};
  await f.client.record('pr97','choice','run',{answer:'A'});await settle();assert.equal(f.client.getState().pending,1);
  f.auth.change('bob');await settle();assert.deepEqual(f.client.exportPending(),[]);
  f.beforeWrite=null;await f.client.record('pr97','start','new-run',{});await settle();
  assert.equal(f.records.get('hubUsers/bob/events/12345678-1234-1234-1234-000000000002').uid,'bob');
  f.auth.change('alice');const reloaded=f.create();await reloaded.ready;await settle();
  assert.equal(f.records.get('hubUsers/alice/events/12345678-1234-1234-1234-000000000001').uid,'alice');
  assert.equal(reloaded.exportPending().length,0);
});
test('switching accounts while a write is in flight never writes the old event under the next UID',async()=>{
  const f=fixture();await f.client.ready;await settle();let release;
  f.beforeWrite=()=>new Promise(r=>{release=r;});
  await f.client.record('pr97','choice','run',{answer:'A'});await tick();
  f.auth.change('bob');await settle();f.beforeWrite=null;
  await f.client.record('pr97','start','bob-run',{});release();await settle();
  assert.equal(f.writes[0].path.startsWith('hubUsers/alice/'),true);
  assert.equal(f.writes[1].path.startsWith('hubUsers/bob/'),true);
  assert.equal(f.client.exportPending().length,0);
});
test('lost acknowledgements are confirmed without duplicating records',async()=>{
  const f=fixture();await f.client.ready;await settle();f.afterWrite=async()=>{throw Error('response lost');};
  await f.client.record('pr97','result','run',{ending:'test'});await settle();
  assert.equal(f.writes.length,1);assert.equal(f.client.exportPending().length,0);
});
test('storage failure is reported and never falsely acknowledged as saved',async()=>{
  const f=fixture();await f.client.ready;await settle();f.storage.setItem=()=>{throw Error('quota');};
  await assert.rejects(f.client.record('pr97','choice','run',{}),/quota/);assert.equal(f.writes.length,0);
});
test('sign-out clears TOEFU display cache while preserving correctly partitioned pending records',async()=>{
  const f=fixture();await f.client.ready;await settle();
  for(const key of ['toeflThreads.lastUid','toeflThreads.lastUser','toeflThreads.cloud.alice']) f.local.set(key,'private');
  f.beforeWrite=async()=>{throw Error('offline');};await f.client.record('pr97','choice','run',{});await settle();
  await f.client.signOut();
  assert.equal(f.client.getState().user,null);assert.equal(f.local.has('toeflThreads.lastUser'),false);assert.equal([...f.local.keys()].filter(k=>k.startsWith('toefu.hub.event.v1.')).length,1);
});
test('cancelling a popup does not unexpectedly redirect',async()=>{
  const f=fixture();await f.client.ready;f.auth.signInWithPopup=async()=>{throw Object.assign(Error('cancelled'),{code:'auth/popup-closed-by-user'});};
  await assert.rejects(f.client.signIn());assert.equal(f.auth.redirected,undefined);
  f.auth.signInWithPopup=async()=>{throw Object.assign(Error('blocked'),{code:'auth/popup-blocked'});};
  await assert.rejects(f.client.signIn(),/彈出視窗/);assert.equal(f.auth.redirected,undefined);
});
test('multiple tabs keep separate pending events without replacing each other',async()=>{
  const f=fixture();await f.client.ready;await settle();const second=f.create();await second.ready;await settle();
  f.beforeWrite=async()=>{throw Error('offline');};
  await Promise.all([f.client.record('pr97','choice','one',{answer:'A'}),second.record('pr97','choice','two',{answer:'B'})]);await settle();
  assert.equal(f.client.exportPending().length,2);
  f.beforeWrite=null;await Promise.all([f.client.flush(),second.flush()]);await settle();
  assert.equal(f.client.exportPending().length,0);
  assert.equal([...f.records.keys()].filter(k=>k.includes('/events/')).length,2);
});
