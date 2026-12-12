import {parseFilter,summarize,toCsv} from './analytics.mjs';
// Server-only handler. No browser Firebase admin key, no IAM or security rule changes.
export function createManagementHandler({verify,allowedAdmins,listEvents,origin='https://toefu.app'}) {
  const admins=new Set(allowedAdmins);
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  const json=(status,data,cors={})=>new Response(JSON.stringify(data),{status,headers:{...headers,...cors,'Content-Type':'application/json; charset=utf-8'}});
  return async request=>{
    if(request.headers.get('Origin')!==origin)return json(403,{error:'forbidden'});
    const cors={'Access-Control-Allow-Origin':origin};
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,...cors,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Authorization, X-Firebase-AppCheck, Content-Type','Access-Control-Max-Age':'300'}});
    if(request.method!=='POST')return json(405,{error:'method'},cors);
    let actor;
    try { actor=await verify(request); } catch { return json(401,{error:'unauthorized'},cors); }
    if(!actor||actor.admin!==true||!admins.has(actor.uid))return json(403,{error:'forbidden'},cors);
    let filter, format;
    try {
      if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))throw Error();
      const reader=request.body?.getReader();if(!reader)throw Error();
      let size=0, chunks=[];
      while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();throw Error();}chunks.push(value);}
      const data=JSON.parse(await new Response(new Blob(chunks)).text());
      format=data.format||'json';if(!['json','csv'].includes(format))throw Error();
      filter=parseFilter(data);
    }catch{return json(400,{error:'invalid filter'},cors);}
    try {
      const rows=await listEvents(filter,10001);
      if(!Array.isArray(rows)||rows.length>10000)return json(413,{error:'too many records; shorten date range'},cors);
      const report=summarize(rows,filter);
      if(format==='csv')return new Response(toCsv(report.csvRows),{headers:{...headers,...cors,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="toefu-aggregate.csv"'}});
      return json(200,{...report,csvRows:undefined},cors);
    }catch{return json(503,{error:'analytics unavailable'},cors);}
  };
}
