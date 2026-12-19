// Only the loopback emulator, only the demo project, only generated fixtures.
// No Admin SDK credentials, configurable remote origins or production implementations.
const project='projects/demo-toefu/databases/(default)/documents';
const uidPattern=/^fixture-[a-z0-9]{8,50}$/;
const roots=['hubUsers','users','profiles','pushTokens'];
const sub=['events','workspaces','preferences'];
const community=['posts','comments','likes','reposts','reports'];
export function fixtureStore(uid,port=8397){
  if(!uidPattern.test(uid)||!Number.isInteger(port)||port<1024||port>65535)throw Error('fixture only');
  const origin='http://127.0.0.1:'+port+'/v1/'+project;
  async function call(path,method='GET',body){
    const response=await fetch(origin+path,{method,redirect:'error',signal:AbortSignal.timeout(5000),
      headers:{'Content-Type':'application/json',Authorization:'Bearer owner'},
      body:body===undefined?undefined:JSON.stringify(body)});
    if(response.status===404&&method==='GET')return null;
    if(!response.ok)throw Error('emulator unavailable '+response.status);
    return response.json();
  }
  function encode(value){
    if(typeof value==='string')return {stringValue:value};
    if(Number.isSafeInteger(value))return {integerValue:String(value)};
    if(Array.isArray(value))return {arrayValue:{values:value.map(encode)}};
    if(typeof value==='boolean')return {booleanValue:value};
    return {mapValue:{fields:fields(value)}};
  }
  const fields=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,encode(v)]));
  const decode=v=>v.mapValue?unpack(v.mapValue.fields):v.arrayValue?(v.arrayValue.values||[]).map(decode):
    v.integerValue!==undefined?Number(v.integerValue):v.stringValue??v.booleanValue??v.timestampValue;
  const unpack=obj=>Object.fromEntries(Object.entries(obj||{}).map(([k,v])=>[k,decode(v)]));
  const ownPath=path=>roots.some(r=>path===r+'/'+uid)||sub.some(s=>new RegExp('^hubUsers/'+uid+'/'+s+'/[a-z0-9_-]+$').test(path));
  const read=async path=>{
    if(!ownPath(path))throw Error('invalid scope');
    const snap=await call('/'+path);
    return snap?unpack(snap.fields):undefined;
  };
  async function list(path){
    if(community.includes(path)){
      const rows=await call(':runQuery','POST',{structuredQuery:{from:[{collectionId:path}],
        where:{fieldFilter:{field:{fieldPath:'uid'},op:'EQUAL',value:{stringValue:uid}}},limit:1001}});
      return rows.filter(r=>r.document).map(r=>r.document);
    }
    if(!sub.some(s=>path==='hubUsers/'+uid+'/'+s))throw Error('unknown path');
    const rows=[];let pageToken='';
    do{
      const p=await call('/'+path+'?pageSize=100&pageToken='+encodeURIComponent(pageToken));
      if(!p)throw Error('missing list');
      rows.push(...(p.documents||[]));pageToken=p.nextPageToken;
      if(rows.length>1000)throw Error('too large');
    }while(pageToken);
    return rows;
  }
  // A narrow emulator facade exercises the same projections as the real SDK.
  function collection(path){
    return {
      id:path,
      doc:id=>{if(id!==uid)throw Error('wrong subject');return {
        parent:{id:path},get:async()=>{const d=await read(path+'/'+id);return {data:()=>d}},
        collection:s=>collection(path+'/'+id+'/'+s)
      }},
      where:(key,op,id)=>{if(key!=='uid'||op!=='=='||id!==uid)throw Error('wrong owner');return collection(path)},
      select:()=>({limit:()=>({get:async()=>{
        const rows=await list(path);
        return {size:rows.length,docs:rows.map(r=>({data:()=>unpack(r.fields)}))};
      }})})
    };
  }
  async function inventory(){
    const docs=[];
    for(const r of roots){const d=await call('/'+r+'/'+uid);if(d)docs.push(d)}
    for(const key of sub)docs.push(...await list('hubUsers/'+uid+'/'+key));
    if(docs.some(d=>!d.name.startsWith(project+'/')||!ownPath(d.name.slice(project.length+1))||
      d.name.includes('/events/')&&d.fields.uid?.stringValue!==uid))throw Error('scope mismatch');
    return docs;
  }
  return {
    collection,
    async seed(){
      const docs={
        ['users/'+uid]:{words:{island:{box:3}},daily:{goal:10},badges:{reader:1},unknown:'never-copy'},
        ['profiles/'+uid]:{name:'測試學員',bio:'這是虛構資料'},
        ['pushTokens/'+uid]:{tokens:['never-copy'],tz:480,prefs:{enabled:false}},
        ['hubUsers/'+uid]:{consentVersion:2},
        ['hubUsers/'+uid+'/preferences/islands']:{fav:[4,5],recent:[4],pin:4,saved:[1]},
        ['hubUsers/'+uid+'/events/example']:{uid,tool:'readplus',kind:'result',runId:'sample',clientAt:1796860800000,payload:'{"score":80}'},
        ['hubUsers/'+uid+'/workspaces/quickdo_sample']:{tool:'quickdo',key:'sample',data:'{"note":"虛構的個人筆記"}'}
      };
      await call(':commit','POST',{writes:Object.entries(docs).map(([key,data])=>({
        update:{name:project+'/'+key,fields:fields(data)},currentDocument:{exists:false}
      }))});
    },
    async review(){
      for(const path of community)if((await list(path)).length)return false;
      for(const root of roots){
        const res=await call('/'+root+'/'+uid+':listCollectionIds','POST',{pageSize:100});
        if(res.nextPageToken||(res.collectionIds||[]).some(s=>root!=='hubUsers'||!sub.includes(s)))return false;
      }
      for(const d of await inventory()){
        const name=d.name.slice(project.length+1);
        if(name.split('/').length===4){
          const nested=await call('/'+name+':listCollectionIds','POST',{pageSize:1});
          if(nested.nextPageToken||nested.collectionIds?.length)return false;
        }
      }
      return true;
    },
    async purge(scope){
      if(!['account','quickdo'].includes(scope))throw Error('unknown scope');
      const docs=(await inventory()).filter(d=>scope==='account'||
        (d.name.includes('/workspaces/')||d.name.includes('/events/'))&&d.fields.tool?.stringValue==='quickdo');
      for(let i=0;i<docs.length;i+=100){
        await call(':commit','POST',{writes:docs.slice(i,i+100).map(d=>({delete:d.name,currentDocument:{updateTime:d.updateTime}}))});
      }
      return true;
    },
    count:async()=> (await inventory()).length
  };
}
