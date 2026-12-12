import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {start,origin} from './preview.mjs'
import {keys} from './local-db.mjs'
import {createManagementHandler} from '../../integrations/management/handler.mjs'
const stop=await start()
try{
 let cookie=''
 async function call(data,status=200,o=origin){
  const response=await fetch(origin+'/api/preview',{method:'POST',headers:{origin:o,cookie,'content-type':'application/json'},body:JSON.stringify(data)})
  assert.equal(response.status,status,JSON.stringify(data))
  if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0]
  return response.json()
 }
 const q=(op,slot=0)=>({slot,op}),a={...q('attempt'),item:'readplus',choice:1,id:randomUUID()}
 for(const route of ['/hub/','/journey/','/profile/','/admin/','/shorts/','/privacy/']){
  const r=await fetch(origin+route);assert.equal(r.status,200);assert.match(await r.text(),/sync\.js/)
 }
 assert.equal((await fetch(origin+'/local-db.mjs')).status,404)
 await call(q('enable'),401)
 await call(q('status'),403,'https://example.invalid')
 assert.equal((await call(q('status'))).enabled,false)
 await call(a,403)
 await call({...a,uid:'unexpected'},400)
 await call({...a,item:'quickdo'},400)
 await call({...a,item:'caption'},400)
 await call({...a,item:'kj'},400)
 assert.equal((await call(q('enable'))).items.length,8)
 const res=await Promise.all([call(a),call(a)])
 assert.equal(res[1].items[4].count,1)
 const ids=keys.map(item=>({...a,id:randomUUID(),item,choice:0}))
 for(const event of ids)await call(event)
 const saved=await call(q('status'))
 assert.deepEqual(saved.items.map(t=>t.count),[1,1,1,1,2,1,1,1])
 assert.deepEqual(saved.items.map(t=>t.correct),[1,0,1,1,1,0,1,0])
 assert.ok(saved.items.every(t=>t.time>0))
 assert.doesNotMatch(JSON.stringify(saved),/uid|payload|demo-|runId|cookie/)
 assert.equal((await call(q('status',1))).enabled,false)
 assert.ok((await call(q('enable',1))).items.every(t=>t.count===0))
 assert.deepEqual(await call(q('status')),saved)
 await call(q('stop'));await call({...a,id:randomUUID()},403)
 assert.deepEqual((await call(q('status'))).items,[])
 assert.deepEqual(await call(q('enable')),saved)
 cookie='';assert.equal((await call(q('status'))).enabled,false)
 assert.ok((await call(q('enable'))).items.every(t=>t.count===0))
 const handler=createManagementHandler({origin,verify:()=>null,allowedAdmins:[],listEvents:()=>assert.fail('must not access')})
 assert.equal((await handler(new Request(origin,{method:'POST',headers:{Origin:origin}}))).status,403)
 console.log('PASS: 6 routes, emulator readback, all 8 item types, duplicate retry, session/slot isolation, opt-in/stop, minimal data, admin denied.')
}finally{await stop()}

