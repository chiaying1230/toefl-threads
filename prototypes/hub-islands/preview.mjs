import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {launch,connect,keys} from './local-db.mjs'
export const origin='http://127.0.0.1:4173'
const page=/^\/(hub|journey|profile|shorts|favorites|recent|privacy|admin|admin\/research)?\/?$/
const media=/^\/assets\/[a-z0-9-]+\.(webp|mp4|svg)$/
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',webp:'image/webp',mp4:'video/mp4',svg:'image/svg+xml'}
export async function start(){
 const em=await launch(),sessions=new Map()
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'")
  res.setHeader('X-Content-Type-Options','nosniff')
  const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
  const path=req.url
  if(req.headers.host!=='127.0.0.1:4173')return send(403,{})
  try{
   if(req.method==='GET'){
    const file=page.test(path)?'/index.html':path
    if(!media.test(file)&&!['/index.html','/catalog.js','/app.js','/film.js','/icons.js','/reports.js','/sync.js','/style.css'].includes(file))return send(404,{})
    let data=await readFile(new URL('./dist'+file,import.meta.url))
    if(file==='/index.html')data=Buffer.from(data.toString().replace('</head>','<script defer src="/sync.js"></script></head>'))
    const headers={'Content-Type':mime[file.split('.').pop()],'Content-Length':data.length}
    // Small local clips, support jumping to a cue.
    if(file.endsWith('.mp4')){
     headers['Accept-Ranges']='bytes'
     const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
     if(range){
      const start=Number(range[1]),end=range[2]?Math.min(+range[2],data.length-1):data.length-1
      if(start>end)return send(416,{})
      res.writeHead(206,{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+data.length,'Content-Length':end-start+1})
      return res.end(data.subarray(start,end+1))
     }
    }
    res.writeHead(200,headers);return res.end(data)
   }
   if(req.method!=='POST'||path!=='/api/preview'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403,{})
   let size=0,parts=[]
   for await(const part of req){size+=part.length;if(size>512)return send(413,{});parts.push(part)}
   let q
   try{q=JSON.parse(Buffer.concat(parts))}catch{return send(400,{})}
   if(!q||![0,1].includes(q.slot)||!['status','enable','stop','attempt'].includes(q.op))return send(400,{})
   const attempt=q.op==='attempt'
   if(Object.keys(q).length!==(attempt?5:2))return send(400,{})
   if(attempt&&(!keys.includes(q.item)||!Number.isInteger(q.choice)||q.choice<0||q.choice>(keys.indexOf(q.item)<5?1:2)||typeof q.id!=='string'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(q.id)))return send(400,{})
   const sid=req.headers.cookie?.match(/(?:^|; )hubDemo=([a-f0-9-]{36})(?:;|$)/)?.[1]
   let session=sessions.get(sid)
   if(!session){
    if(q.op!=='status')return send(401,{})
    if(sessions.size>=100)return send(429,{})
    const id=randomUUID()
    session=[0,1].map(()=>({db:connect(em,'demo-'+randomUUID()),enabled:false,tail:Promise.resolve(),ids:new Set()}))
    sessions.set(id,session);res.setHeader('Set-Cookie','hubDemo='+id+'; HttpOnly; SameSite=Strict; Path=/api/')
   }
   const slot=session[q.slot]
   const job=slot.tail.then(async()=>{
    if(q.op==='enable'){await slot.db.consent();slot.enabled=true}
    if(q.op==='stop')slot.enabled=false
    if(attempt){
     if(!slot.enabled)return send(403,{})
     if(!slot.ids.has(q.id)){
      if(slot.ids.size>=500)return send(429,{})
      await slot.db.attempt(q.item,q.choice,q.id)
      slot.ids.add(q.id)
     }
    }
    const items=slot.enabled?await slot.db.read():[]
    send(200,{enabled:slot.enabled,items})
   })
   slot.tail=job.catch(()=>{});await job
  }catch(e){send(e.code==='ENOENT'?404:503,{error:'preview unavailable'})}
 })
 try{await new Promise((ok,fail)=>server.once('error',fail).listen(4173,'127.0.0.1',ok))}
 catch(e){await em.stop();throw e}
 return async()=>{server.close();server.closeAllConnections();await em.stop()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const stop=await start()
 console.log('toEfu local Firestore preview: '+origin+'/hub/  (Ctrl+C to stop)')
 if(process.argv.includes('--open')&&process.platform==='win32'){
  spawn('rundll32.exe',['url.dll,FileProtocolHandler',origin+'/journey/'],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.log('Open '+origin+'/journey/'))
 }
 for(const k of ['SIGINT','SIGTERM'])process.once(k,async()=>{await stop();process.exit(0)})
}

