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
  if(until<=from || until-from>31*DAY) throw Error('select 1–31 days');
  const tool=input.tool||'all', kind=input.kind||'all';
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
  const groups=new Map(), daily=new Map();
  for(const row of rows) {
    const r=normalize(row);
    if(!r||r.receivedAt<filter.from||r.receivedAt>=filter.until||
       filter.tool!=='all'&&r.tool!==filter.tool||filter.kind!=='all'&&r.kind!==filter.kind)continue;
    if(!groups.has(r.tool))groups.set(r.tool,new Map());
    const users=groups.get(r.tool);
    if(!users.has(r.owner))users.set(r.owner,new Set());
    users.get(r.owner).add(r.day);
    const key=[r.day,r.tool,r.kind].join('|');
    if(!daily.has(key))daily.set(key,{day:r.day,tool:r.tool,kind:r.kind,users:new Set(),events:0});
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
    popularity.push({tool,activeAccounts:users.size,returningAccounts:showReturn?returning:null,returnRate:showReturn?returning/users.size:null});
  }
  popularity.sort((a,b)=>b.activeAccounts-a.activeAccounts||a.tool.localeCompare(b.tool));
  const csvRows=[...daily.values()].filter(d=>d.users.size>=MIN_GROUP)
    .map(({day,tool,kind,users,events})=>({day,tool,kind,activeAccounts:users.size,events}))
    .sort((a,b)=>a.day.localeCompare(b.day)||a.tool.localeCompare(b.tool)||a.kind.localeCompare(b.kind));
  return {popularity,csvRows,minimumGroup:MIN_GROUP,timezone:'Asia/Taipei',
    coverage:'Consented hub events only; direct TOEFU activity, legacy anonymous tools and D1-only events not measured'};
}
export function toCsv(rows) {
  // Fixed schema and validated enum/date/numeric values only; no user text.
  const header='day,tool,kind,active_accounts,events';
  return [header,...rows.map(r=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(r.day)||!TOOLS.has(r.tool)||!KINDS.has(r.kind)||
      !Number.isSafeInteger(r.activeAccounts)||r.activeAccounts<MIN_GROUP||
      !Number.isSafeInteger(r.events)||r.events<r.activeAccounts)throw Error('invalid aggregate');
    return [r.day,r.tool,r.kind,r.activeAccounts,r.events].join(',');
  })].join('\r\n')+'\r\n';
}
