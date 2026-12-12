// Only for the loopback demo emulator. Never initialize a real Firebase app.
import {randomUUID} from 'node:crypto'
import {spawn} from 'node:child_process'
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir,homedir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
const project='demo-toefu-hub'
const root='projects/'+project+'/databases/(default)/documents'
const origin='http://127.0.0.1:18089'
const s=stringValue=>({stringValue}),n=integerValue=>({integerValue:String(integerValue)})
const localRules=`
    // Emulator-only quiz type. Never included in deployed rules or admin analytics.
    match /previewQuiz/{uid}/attempts/{id} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow create: if request.auth != null && request.auth.uid == uid
        && id.matches('^[a-f0-9-]{36}$')
        && get(/databases/$(database)/documents/hubUsers/$(uid)).data.consentVersion == 2
        && request.resource.data.keys().hasOnly(['item','correct','receivedAt'])
        && request.resource.data.item in ['tang-jing-ye-si-001','p14','toeic-017','toefu']
        && request.resource.data.correct is bool
        && request.resource.data.receivedAt == request.time;
    }
`
export async function launch(){
 const dir=await mkdtemp(join(tmpdir(),'toefu-demo-'))
 const rules=await readFile(new URL('../../firestore.rules',import.meta.url),'utf8')
 const marker='match /databases/{database}/documents {'
 if(!rules.includes(marker))throw Error('Unexpected rules version')
 await writeFile(join(dir,'local.rules'),rules.replace(marker,()=>marker+localRules))
 const jar=join(homedir(),'.cache','firebase','emulators','cloud-firestore-emulator-v1.19.8.jar')
 const child=spawn('java',['-jar',jar,'--host','127.0.0.1','--port','18089','--project_id',project,'--single_project_mode','true','--single_project_mode_error','true','--rules',join(dir,'local.rules')],{windowsHide:true,stdio:['ignore','pipe','pipe']})
 let output='',failed=false
 const capture=b=>{output=(output+b).slice(-8000)}
 child.stdout.on('data',capture);child.stderr.on('data',capture)
 child.on('error',()=>{failed=true})
 process.once('exit',()=>child.kill())
 const stop=async()=>{child.kill();await rm(dir,{recursive:true,force:true})}
 for(let i=0;i<100&&!failed&&child.exitCode===null;i++){
  if(output.includes('Dev App Server is now running')&&output.includes(origin)){
   const r=await fetch(origin,{redirect:'error',signal:AbortSignal.timeout(3000)})
   if(r.ok)return {stop,alive:()=>child.exitCode===null&&!child.killed}
  }
  await delay(200)
 }
 await stop();throw Error('Local emulator unavailable. Check Java 21, Firestore emulator 1.19.8 and port 18089.')
}
// Ephemeral identities recognized by the local Firebase emulator only. No service account.
function identity(uid){
 if(!/^demo-[a-f0-9-]{36}$/.test(uid))throw Error('demo identity required')
 const ts=Math.floor(Date.now()/1000),enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
 return enc({alg:'none',typ:'JWT'})+'.'+enc({iss:'https://securetoken.google.com/'+project,aud:project,sub:uid,user_id:uid,iat:ts,exp:ts+600,auth_time:ts,firebase:{sign_in_provider:'anonymous',identities:{}}})+'.'
}
export const keys=['toefu','pr97','where-they-sit','zhuyin','readplus','tang-jing-ye-si-001','p14','toeic-017']
const answers=[0,1,0,0,1,1,0,2]
export function connect(emulator,uid){
 const hub='hubUsers/'+uid,quiz='previewQuiz/'+uid+'/attempts'
 async function send(path,body){
  if(!emulator.alive())throw Error('emulator stopped')
  const res=await fetch(origin+'/v1/'+root+path,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(15000),
   headers:{Authorization:'Bearer '+identity(uid),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
  if(res.status===404&&!body)return null
  if(!res.ok)throw Error('emulator '+res.status)
  return res.json()
 }
 function commit(path,fields,fieldPath,createOnly=false){
  return send(':commit',{writes:[{update:{name:root+'/'+path,fields},updateTransforms:[{fieldPath,setToServerValue:'REQUEST_TIME'}],...(createOnly?{currentDocument:{exists:false}}:{})}]})
 }
 async function consented(){return (await send('/'+hub))?.fields?.consentVersion?.integerValue==='2'}
 async function list(path){
  const docs=[];let token
  do{
   const res=await send('/'+path+'?pageSize=200'+(token?'&pageToken='+encodeURIComponent(token):''))
   if(!res)throw Error('missing collection')
   docs.push(...(res.documents||[]));token=res.nextPageToken
   if(docs.length>1000)throw Error('preview limit')
  }while(token)
  return docs
 }
 return {
  consent:()=>commit(hub,{consentVersion:n(2)},'consentedAt'),
  async attempt(item,choice,id){
   const i=keys.indexOf(item)
   if(i<0||!Number.isInteger(choice)||choice<0||choice>(i<5?1:2)||!(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)))throw Error('invalid attempt')
   const correct=choice===answers[i]
   if(i===0||i>=5)return commit(quiz+'/'+id,{item:s(item),correct:{booleanValue:correct}},'receivedAt',true)
   return commit(hub+'/events/'+id,{uid:s(uid),tool:s(item),kind:s(i===2?'choice':'result'),runId:s(id),
    payload:s(JSON.stringify({correct})),clientAt:n(Date.now()),schemaVersion:n(1),consentVersion:n(2)},'receivedAt',true)
  },
  async read(){
   if(!await consented())throw Error('no consent')
   const [a,b]=await Promise.all([list(hub+'/events'),list(quiz)])
   const items=keys.map(()=>({count:0,correct:0,last:null,time:0}))
   for(const {fields:f} of [...a,...b]){
    const index=keys.indexOf(f.item?.stringValue||f.tool?.stringValue)
    if(index<0)continue
    const ok=f.correct?.booleanValue??JSON.parse(f.payload.stringValue).correct
    const stamp=Date.parse(f.receivedAt.timestampValue)
    if(typeof ok!=='boolean'||!Number.isFinite(stamp))continue
    const r=items[index];r.count++;r.correct+=Number(ok)
    if(stamp>=r.time){r.last=ok;r.time=stamp}
   }
   return items
  }
 }
}



