import whereWorker from '../server/where-worker.mjs';
import {createKjHandler} from '../server/kj-handler.mjs';
import {createHubHandler} from '../server/hub-handler.mjs';
import {handleGrade} from '../server/grade.mjs';
// The handler keeps its per-instance burst guard between requests, not user records.
let handler,whereHandler,kjHandler;
const page='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>READ+ 學習服務 · toEfu</title><style>body{font:16px/1.8 system-ui,sans-serif;background:#f5f8fe;color:#17283e;margin:0;padding:8vh 24px}main{max-width:640px;margin:auto;background:white;border:1px solid #dce5f3;padding:32px;border-radius:20px}h1{font-size:30px}a{color:#2457d6}p{margin:18px 0}</style><main><p>toEfu · READ+</p><h1>閱讀服務已準備好</h1><p>請從 toEfu 工具入口，使用 Google 帳號開始閱讀闖關。這裡處理經過登入驗證的批改、提示與報告請求。</p><p>玩家紀錄不會顯示在這個頁面。</p><a href="https://toefu.app/hub/">前往工具入口</a></main></html>';
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname.startsWith('/api/kj/')){kjHandler??=createKjHandler();return kjHandler(request,env);}
    if(url.pathname==='/api/health')return Response.json({status:'ok',aiConfigured:!!(env.ANTHROPIC_API_KEY||env.ANTHROPIC_AUTH_TOKEN)},{headers:{'Cache-Control':'no-store'}});
    if(url.pathname==='/api/where-chat'){
      whereHandler??=createHubHandler({grade:async body=>{
        const response=await whereWorker.fetch(new Request('https://internal.invalid/',{method:'POST',headers:{Origin:'https://toefu.app','Content-Type':'application/json'},body:JSON.stringify(body)}),{ANTHROPIC_API_KEY:env.ANTHROPIC_API_KEY},{waitUntil:()=>{}});
        return {status:response.status,json:await response.json()};
      }});
      return whereHandler(request);
    }
    if(url.pathname==='/api/hub-grade'){
      handler??=createHubHandler({grade:(body,options)=>handleGrade(body,{...options,env})});
      return handler(request);
    }
    if(url.pathname==='/'&&request.method==='GET')return new Response(page,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",'X-Content-Type-Options':'nosniff'}});
    return new Response('Not found',{status:404});
  }
};
