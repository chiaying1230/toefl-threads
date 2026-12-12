import {verifyRequest} from './hub-auth.mjs';
import {handleGrade} from './grade.mjs';
import {verifyConsent} from './kj-handler.mjs';
// Separate endpoint: preserves the existing READ+ site's behavior during migration.
export function createHubHandler({verify=verifyRequest,grade=handleGrade,consent=verifyConsent,now=Date.now,limit=30}={}){
  const windows=new Map();
  return async request=>{
    const origin=request.headers.get('Origin');
    const allowed=origin==='https://toefu.app';
    const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin',...(allowed?{'Access-Control-Allow-Origin':origin}: {})};
    const reply=(status,json)=>new Response(JSON.stringify(json),{status,headers});
    if(!allowed)return reply(403,{error:'來源未開放'});
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization, X-Firebase-AppCheck','Access-Control-Max-Age':'600'}});
    if(request.method!=='POST')return reply(405,{error:'只接受 POST'});
    let user;try{user=await verify(request);}catch{return reply(401,{error:'請重新登入後再試一次'});}
    // Per-instance burst guard, not a distributed quota or a guarantee about total API spending.
    const minute=Math.floor(now()/60000),bucket=windows.get(user.uid);
    if(bucket?.minute===minute&&bucket.count>=limit)return reply(429,{error:'請稍候再試'});
    if(windows.size>4096)for(const [uid,value]of windows)if(value.minute!==minute)windows.delete(uid);
    if(windows.size>8192&&!windows.has(user.uid))return reply(429,{error:'請稍候再試'});
    windows.set(user.uid,{minute,count:bucket?.minute===minute?bucket.count+1:1});
    if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return reply(415,{error:'請使用 JSON'});
    const reader=request.body?.getReader();if(!reader)return reply(400,{error:'請求沒有內容'});
    const chunks=[];let size=0;
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>64000){await reader.cancel();return reply(413,{error:'請求內容太大'});}chunks.push(value);}
    const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    let body;try{body=JSON.parse(new TextDecoder().decode(bytes));}catch{return reply(400,{error:'請求不是正確的 JSON'});}
    try{await consent(request,user.uid);}catch{return reply(403,{error:'請先確認工具紀錄說明'});}
    try{const result=await grade(body,{signal:request.signal});return reply(result.status,result.json);}
    catch{return reply(502,{error:'AI 服務暫時無法使用'});}
  };
}
