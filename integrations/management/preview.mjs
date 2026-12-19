// Local synthetic fixture only. No Firebase credentials or live connections.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createManagementHandler} from './handler.mjs';
import {buildWeek,parseFilter} from './analytics.mjs';

const host='127.0.0.1:4196',origin='http://'+host;
const cookie='toefu_preview='+randomUUID();
const weeks=new Map();
for(const [index,from,to] of [[0,'2026-12-07','2026-12-13'],[1,'2026-11-30','2026-12-06'],[2,'2026-11-23','2026-11-29']]){
  const f=parseFilter({from,to}), rows=[];
  for(const [tool,start,n,returns] of [['readplus',0,95-index*15,52-index*13],['zhuyin',60,70+index*5,21],
    ['pr97',117,35+index*5,5],['kj',40,30,3],['where-they-sit',90,20,9],['caption',1,3,1]]){
    for(let i=0;i<n;i++){
      const uid='fixture-'+(start+i);
      const event=(kind,day)=>rows.push({owner:uid,uid,tool,kind,receivedAt:f.from+day*86400000+3600000});
      event('open',0);
      if(i<returns)event('open',2);
      if(i<n*.85)event('start',0);
      if(i<n*.6)event('result',0);
    }
  }
  weeks.set(f.from,{...buildWeek(rows,f),released:true,csvApproved:index!==2});
}
const run=createManagementHandler({origin,allowedAdmins:['fixture-owner'],
  verify:async r=>{
    if(!r.headers.get('cookie')?.split('; ').includes(cookie))throw Error();
    return {uid:'fixture-owner',admin:true};
  },reserve:async()=>true,audit:async()=>{},loadWeek:async key=>weeks.get(key)
});
const files=new Map([['/admin/',['admin/index.html','text/html; charset=utf-8']],['/admin/admin.js',['admin/admin.js','text/javascript']],
  ['/admin/admin.css',['admin/admin.css','text/css']],['/hub/islands/assets/actors.webp',['hub/islands/assets/actors.webp','image/webp']]]);
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.headers.host!==host){res.writeHead(403).end();return}
  try{
    if(req.url==='/admin/report'&&req.method==='POST'){
      const r=await run(new Request(origin+req.url,{method:'POST',headers:req.headers,body:req,duplex:'half'}));
      res.writeHead(r.status,Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()));return;
    }
    if(req.method!=='GET'||!files.has(req.url)){res.writeHead(404).end();return}
    const [file,type]=files.get(req.url);
    const bytes=await readFile(new URL('../../'+file,import.meta.url));
    if(req.url==='/admin/')res.setHeader('Set-Cookie',cookie+'; Path=/admin/; HttpOnly; SameSite=Strict');
    res.writeHead(200,{'Content-Type':type}).end(bytes);
  }catch{res.writeHead(500).end()}
}).listen(4196,'127.0.0.1',()=>console.log(origin+'/admin/'));
