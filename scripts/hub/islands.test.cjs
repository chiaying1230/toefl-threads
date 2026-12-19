const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8')
const app=source('hub/islands/app.js')
const catalog=JSON.parse(source('hub/catalog.json'))
const segment=(from,to)=>app.slice(app.indexOf(from),app.indexOf(to,app.indexOf(from)))
test('only plain online website home moves to the toolbox',()=>{
 for(const [pathname,hash,search,standalone,onLine,expected] of [
  ['/','','',false,true,'/hub/'],['/index.html','','',false,true,null],
  ['/','#/t/abc','',false,true,null],['/','','?from=quiz',false,true,null],
  ['/','','',true,true,null],['/','','',false,false,null]
 ]){
  let actual=null
  vm.runInNewContext(source('js/platform-entry.js'),{location:{pathname,hash,search,replace:v=>actual=v},navigator:{onLine},matchMedia:()=>({matches:standalone})})
  assert.equal(actual,expected)
 }
})
test('eight login continuations keep tool routes and separate device history',()=>{
 const shared=new Map()
 for(const [index,t] of catalog.slice(1).entries()){
  let destination,listener
  const account={getState:()=>({user:{uid:'test-'+index},consented:true}),subscribe:fn=>{listener=fn},enqueue(){}}
  const nodes={'entry-catalog':{textContent:JSON.stringify(catalog)}}
  const c=vm.createContext({document:{getElementById:id=>nodes[id]??={classList:{add(){}}}},HubAccount:account,location:{search:'?tool='+t.id,replace:d=>destination=d},URLSearchParams,URL,localStorage:{getItem:k=>shared.get(k),setItem:(k,v)=>shared.set(k,v)},crypto:require('node:crypto').webcrypto})
  vm.runInContext(source('hub/entry.js'),c)
  vm.runInContext(source('hub/login.js'),c)
  listener({ready:true,user:null,status:'signed-out'})
  listener({ready:true,user:{name:'test'},status:'needs-consent',consented:false})
  assert.equal(destination,undefined)
  listener({...account.getState(),ready:true,status:'connected'})
  assert.equal(destination,index?t.destination:'/index.html')
  assert.deepEqual(JSON.parse(shared.get('toefu.islands.1:prefs:user:test-'+index)).recent,[index])
 }
})
test('history requests only the current learner’s metadata after consent',async()=>{
 const records=['quickdo','kj','caption','readplus','pr97'].map(tool=>({document:{fields:{tool:{stringValue:tool},kind:{stringValue:'result'},receivedAt:{timestampValue:'2026-12-01T00:00:00Z'}}}}))
 let calls=0,respond
 const c=vm.createContext({identity:{user:{uid:'learner1'},consented:false},HubAccount:{requestHeaders:async()=>({}),getState:()=>c.identity},generation:1,inFlight:null,activity:[],reportState:'',page:'hub',window:{FIREBASE_CONFIG:{projectId:'demo-test'}},T:catalog.slice(1).map((t,i)=>({...t,i})),setTimeout,clearTimeout,AbortController,fetch:async (url,options)=>{
  calls++;assert.ok(url.endsWith('/hubUsers/learner1:runQuery'))
  const q=JSON.parse(options.body).structuredQuery
  assert.deepEqual(q.select.fields.map(f=>f.fieldPath),['tool','kind','receivedAt'])
  assert.equal(q.limit,200);return {ok:true,json:async()=>records}
 }})
 vm.runInContext(segment('const learning=','function historyPanel'),c)
 await c.fetchHistory();assert.equal(calls,0)
 c.identity.consented=true;await c.fetchHistory()
 assert.equal(c.reportState,'ready');assert.deepEqual(Array.from(c.activity,e=>e.i),[4,1])
 c.activity=[];c.fetch=()=>new Promise(resolve=>{respond=resolve})
 const pending=c.fetchHistory();await new Promise(setImmediate)
 c.generation++;c.identity.user.uid='learner2'
 respond({ok:true,json:async()=>records});await pending
 assert.equal(c.activity.length,0)
})
test('only release assets and original consent controls are shipped',()=>{
 const html=source('hub/index.html')
 for(const id of ['accept','consent','signin','signout','retry','export','account-status','sync-status'])assert.ok(html.includes('id="'+id+'"'))
 assert.doesNotMatch(html+app+source('hub/islands/film.js'),/previewDB|te-demo-v2|reports\.js|localhost|127\.0\.0\.1|虛構資料|示範帳號|\/admin\//)
 for(const asset of ['actors.webp','islands.webp','p14.mp4','tang-jing-ye-si-001.mp4','toeic-017.mp4'])assert.ok(fs.statSync(path.join(__dirname,'../../hub/islands/assets',asset)).size>10000)
})

test('unset and invalid pins never carry into another profile',()=>{
 const c=vm.createContext({identity:{consented:true},owner:'beta',T:[{i:0}],read:()=>({})})
 vm.runInContext(segment('function loadPerson','function save'),c)
 assert.equal(c.loadPerson().pin,null)
 c.read=()=>({pin:'0',fav:[99,-1],recent:[-1],saved:[-1,4]})
 const prefs=c.loadPerson()
 assert.equal(prefs.pin,null);assert.equal(prefs.fav.length+prefs.recent.length+prefs.saved.length,0)
 c.read=()=>({pin:0});assert.equal(c.loadPerson().pin,0)
})
