import {parseFilter,selectWeek,toCsv} from './analytics.mjs';
// Server-only handler. No browser Firebase admin key, no IAM or security rule changes.
export function createManagementHandler({verify,allowedAdmins,loadWeek,reserve,audit,origin='https://toefu.app'}) {
  const admins=new Set(allowedAdmins);
  const limits=new Map();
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
    const now=Date.now(), recent=(limits.get(actor.uid)||[]).filter(t=>now-t<60000);
    if(recent.length>=6)return json(429,{error:'rate limited'},cors);
    limits.set(actor.uid,[...recent,now]);
    let filter, format;
    try {
      if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))throw Error();
      const reader=request.body?.getReader();if(!reader)throw Error();
      let size=0, chunks=[];
      while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();throw Error();}chunks.push(value);}
      const data=JSON.parse(await new Response(new Blob(chunks)).text());
      if(Object.keys(data).some(k=>!['from','to','tool','kind','format'].includes(k)))throw Error();
      format=data.format??'json';if(!['json','csv'].includes(format))throw Error();
      filter=parseFilter(data);
    }catch{return json(400,{error:'invalid filter'},cors);}
    try {
      if(!await reserve(actor.uid,now))return json(429,{error:'rate limited'},cors);
      await audit({action:'management_aggregate',format,from:filter.from});
      const week=await loadWeek(filter.from);
      if(week?.released!==true||format==='csv'&&week.csvApproved!==true)return json(403,{error:'not released'},cors);
      const report=selectWeek(week,filter);
      if(format==='csv')return new Response(toCsv(report.csvRows),{headers:{...headers,...cors,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="toefu-aggregate.csv"'}});
      return json(200,{...report,csvApproved:week.csvApproved===true},cors);
    }catch{return json(503,{error:'analytics unavailable'},cors);}
  };
}
