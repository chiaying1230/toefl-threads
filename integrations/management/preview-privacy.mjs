// Local-only application. Not an authentication or deployment adapter.
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openLab} from './privacy-lab.mjs';
const host='127.0.0.1:4197',origin='http://'+host;
const lab=openLab(join(tmpdir(),'toefu-privacy-'+randomUUID()+'.sqlite'));
const sessions=new Map(),files=new Map([
 ['/privacy/',['index.html','text/html; charset=utf-8']],
 ['/privacy/lab.js',['lab.js','text/javascript']],
 ['/privacy/lab.css',['lab.css','text/css']]
]);
let count=0;
const json=(res,data,status=200)=>res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(data));
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  if(req.headers.host!==host)return json(res,{},403);
  try{
    let session=req.headers.cookie?.split('; ').find(x=>x.startsWith('toefu_lab='))?.slice(10);
    if(req.method==='GET'&&files.has(req.url)){
      if(req.url==='/privacy/'&&!sessions.has(session)){
        if(sessions.size>=24)return json(res,{},429);
        session=randomUUID();sessions.set(session,{});
        res.setHeader('Set-Cookie','toefu_lab='+session+'; HttpOnly; SameSite=Strict; Path=/privacy/');
      }
      const [file,type]=files.get(req.url);
      const data=await readFile(new URL('./privacy-preview/'+file,import.meta.url));
      return res.writeHead(200,{'Content-Type':type}).end(data);
    }
    const state=sessions.get(session);
    if(!state||req.headers.origin!==origin||req.method!=='POST'||req.url!=='/privacy/simulate'||
      req.headers['content-type']!=='application/json')return json(res,{},403);
    let body='';
    for await(const chunk of req){body+=chunk;if(body.length>256)return json(res,{},413)}
    const input=JSON.parse(body);
    if(Object.keys(input).some(k=>!['action','confirm'].includes(k)))return json(res,{},400);
    if(state.busy)return json(res,{},409);
    state.busy=true;
    try{
      const {action,confirm}=input;
      if(action==='new'||action==='shared'||action==='status'&&!state.lab){
        if(++count>48)return json(res,{},429);
        const fresh=lab.bind('fixture-'+randomUUID().replaceAll('-',''));
        await fresh.seed(action==='shared');
        state.lab=fresh;state.shared=action==='shared';state.result=null;
      }else if(action==='copy'){
        const file=await state.lab.copy();
        res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="toefu-demo-partial.json"'});
        return res.end(Buffer.from(await file.arrayBuffer()));
      }else if(action==='quickdo'){
        state.result=await state.lab.quickdo(confirm);
      }else if(action==='erase'||action==='interrupt'){
        state.result=await state.lab.run(confirm,action==='interrupt');
      }else if(action!=='status')return json(res,{},400);
      return json(res,{...await state.lab.status(),shared:state.shared,result:state.result});
    }finally{state.busy=false}
  }catch{return json(res,{error:'fixture unavailable'},409)}
}).listen(4197,'127.0.0.1',()=>console.log(origin+'/privacy/'));
