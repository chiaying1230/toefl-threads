/* Privacy-minimizing analytics. Input must come from an authorized SERVER adapter.
   Never return raw events, payloads, user IDs, or persistent pseudonyms. */
const TOOLS = new Set(['toefu','pr97','readplus','where-they-sit','zhuyin','quickdo','kj','caption']);
const KINDS = new Set(['open','start','choice','result','message','abandon','trace','snapshot','page','hint','action']);
const MIN_GROUP = 5;
const DAY = 86400000;
function dateKey(ms) {
  return new Date(ms + 8*3600000).toISOString().slice(0,10);
}
function parseDate(value) {
  if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Error('invalid date');
  const ms=Date.parse(value+'T00:00:00+08:00');
  if(!Number.isFinite(ms) || dateKey(ms)!==value) throw Error('invalid date');
  return ms;
}
export function parseFilter(input) {
  const from=parseDate(input.from), until=parseDate(input.to)+DAY;
  if(until-from!==7*DAY || new Date(from+8*3600000).getUTCDay()!==1 || until>Date.now()) throw Error('select one completed Monday–Sunday week');
  const tool=input.tool??'all', kind=input.kind??'all';
  if(tool!=='all'&&!TOOLS.has(tool)||kind!=='all'&&!KINDS.has(kind)) throw Error('invalid filter');
  return {from,until,tool,kind};
}
function normalize(row) {
  // Only trust the UID from the document path, not user-provided data.
  if(typeof row.owner!=='string'||!row.owner||row.uid!==row.owner) return null;
  if(!Number.isSafeInteger(row.receivedAt)||row.receivedAt<0||!KINDS.has(row.kind))return null;
  let tool=row.tool;
  if(tool==='hub' && row.kind==='open') {
    try { tool=JSON.parse(row.payload).tool; } catch { return null; }
  }
  if(!TOOLS.has(tool))return null;
  return {owner:row.owner,tool,kind:row.kind,day:dateKey(row.receivedAt),receivedAt:row.receivedAt};
}
export function summarize(rows, filter) {
  const groups=new Map(), daily=new Map(), caps=new Map();
  const round=n=>Math.floor(n/5)*5;
  const week=dateKey(filter.from);
  for(const row of rows) {
    const r=normalize(row);
    if(!r||r.receivedAt<filter.from||r.receivedAt>=filter.until||
       filter.tool!=='all'&&r.tool!==filter.tool||filter.kind!=='all'&&r.kind!==filter.kind)continue;
    const capKey=JSON.stringify([r.owner,r.day,r.tool,r.kind]);
    const count=caps.get(capKey)||0;if(count>=20)continue;caps.set(capKey,count+1);
    if(!groups.has(r.tool))groups.set(r.tool,new Map());
    const users=groups.get(r.tool);
    if(!users.has(r.owner))users.set(r.owner,new Set());
    users.get(r.owner).add(r.day);
    const key=[week,r.tool,r.kind].join('|');
    if(!daily.has(key))daily.set(key,{day:week,tool:r.tool,kind:r.kind,users:new Set(),events:0});
    const d=daily.get(key);d.users.add(r.owner);d.events++;
  }
  // Suppress the entire tool if fewer than five distinct accounts or if
  // either returning/nonreturning subgroup is small. Suppression is NOT a
  // proof of anonymity: overlapping queries and outside data may reveal counts.
  const popularity=[];
  for(const [tool, users] of groups){
    if(users.size<MIN_GROUP)continue;
    const returning=[...users.values()].filter(days=>days.size>=2).length;
    const showReturn=returning>=MIN_GROUP && users.size-returning>=MIN_GROUP;
    popularity.push({tool,activeAccounts:round(users.size),returningAccounts:showReturn?round(returning):null,returnRate:showReturn?Math.floor(returning/users.size*20)/20:null});
  }
  popularity.sort((a,b)=>b.activeAccounts-a.activeAccounts||a.tool.localeCompare(b.tool));
  const csvRows=[...daily.values()].filter(d=>d.users.size>=MIN_GROUP)
    .map(({day,tool,kind,users,events})=>({day,tool,kind,activeAccounts:round(users.size),events:round(events)}))
    .sort((a,b)=>a.day.localeCompare(b.day)||a.tool.localeCompare(b.tool)||a.kind.localeCompare(b.kind));
  const pairs=[];
  // Include only pairs with a reportable overlap AND both reportable complements.
  for(const [left,a] of groups)for(const [right,b] of groups){
    if(left>=right)continue;
    const both=[...a.keys()].filter(uid=>b.has(uid)).length;
    if(Math.min(both,a.size-both,b.size-both)>=MIN_GROUP)pairs.push({left,right,accounts:round(both)});
  }
  return {popularity,csvRows,pairs,minimumGroup:MIN_GROUP,approximate:true,timezone:'Asia/Taipei',
    coverage:'Consented hub events only; direct TOEFU activity, legacy anonymous tools and D1-only events not measured'};
}
export function toCsv(rows) {
  // Fixed schema and validated enum/date/numeric values only; no user text.
  const header='week_start,tool,kind,active_accounts,events';
  return [header,...rows.map(r=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(r.day)||!TOOLS.has(r.tool)||!KINDS.has(r.kind)||
      !Number.isSafeInteger(r.activeAccounts)||r.activeAccounts<MIN_GROUP||
      !Number.isSafeInteger(r.events)||r.events<r.activeAccounts)throw Error('invalid aggregate');
    return [r.day,r.tool,r.kind,r.activeAccounts,r.events].join(',');
  })].join('\r\n')+'\r\n';
}

export function buildWeek(rows,filter){
  if(!Array.isArray(rows)||rows.length>10000)throw new RangeError('source limit');
  const {from,until}=filter;
  const {popularity,csvRows,pairs}=summarize(rows,{from,until,tool:'all',kind:'all'});
  return {version:1,from,until,popularity,csvRows,pairs};
}
// Never pass through arbitrary fields from a published snapshot.
export function selectWeek(week,f){
  if(week?.version!==1||week.from!==f.from||week.until!==f.until)throw Error('week missing');
  const valid=n=>Number.isSafeInteger(n)&&n>=5&&n%5===0;
  const chosen=t=>f.tool==='all'||t===f.tool;
  const popularity=week.popularity.filter(r=>chosen(r.tool)).map(({tool,activeAccounts,returningAccounts,returnRate})=>{
    if(!TOOLS.has(tool)||!valid(activeAccounts)||
       !(returningAccounts===null&&returnRate===null||
       valid(returningAccounts)&&returningAccounts<=activeAccounts-5&&Number.isFinite(returnRate)&&returnRate>=0&&returnRate<1&&Number.isInteger(returnRate*20)))throw Error('bad release');
    return {tool,activeAccounts,returningAccounts,returnRate};
  });
  const pairs=week.pairs.filter(p=>chosen(p.left)||chosen(p.right)).map(({left,right,accounts})=>{
    if(!TOOLS.has(left)||!TOOLS.has(right)||left>=right||!valid(accounts))throw Error('bad pair');
    return {left,right,accounts};
  });
  const csvRows=week.csvRows.filter(r=>chosen(r.tool)&&(f.kind==='all'||f.kind===r.kind))
    .map(({day,tool,kind,activeAccounts,events})=>{
      if(day!==dateKey(f.from)||!valid(activeAccounts)||!valid(events))throw Error('bad release');
      return {day,tool,kind,activeAccounts,events};
    });
  toCsv(csvRows);
  return {popularity,pairs,csvRows};
}
