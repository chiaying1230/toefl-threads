HubTools.emit('start',{blankWorkspace:true});

/* ===================== 儲存層 ===================== */
const Local={get:(key,fallback)=>HubTools.store.get(key,fallback),set:(key,value)=>HubTools.store.set(key,value)};
const Cloud={cfg:{url:'',key:''},get enabled(){return false;}};
const setSyncDot = s => document.getElementById('sync-dot').className = s;

/* ===================== 狀態 ===================== */
const TAG_COLORS = ['#4F46E5','#D97706','#0D9488','#DB2777','#7C3AED','#0891B2','#65A30D','#E11D48','#A16207','#475569'];
const MOODS = ['😡','😞','😐','🙂','🤩'];
let tasks=[], tags=[], goals=[], moods={}, memo={text:'',upd:0}, logs=[], timers=[], revealNext=true, logDay=null;
let filter='all', view='today', searchQ='', reviewTs=null, lastBackup=null, backupSnooze=0, reviewSeen=0, lastSyncOk=0;
let focusTs=null, weekTs=null, pendingPush=[], calMonth, lastAddedId=null, memoOpen=false;
const openGroups=new Set();
const composer={due:null,time:null,pri:false,repeat:null,tags:new Set(),dur:null,goal:null};
const isDesktop = () => matchMedia('(min-width:900px)').matches;
const buzz = (ms=12) => { try{ navigator.vibrate && navigator.vibrate(ms); }catch(e){} };

/* ===================== 日期工具 ===================== */
const dayMs=86400000;
const startOfDay = d => { const x=new Date(d); x.setHours(0,0,0,0); return x.getTime(); };
const todayTs = () => startOfDay(new Date());
const mondayOf = ts => { const d=new Date(ts); return startOfDay(new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7))); };
const WD='日一二三四五六';
function fmtDue(ts){
  const diff=Math.round((ts-todayTs())/dayMs);
  if(diff===0)return'今天'; if(diff===1)return'明天'; if(diff===2)return'後天'; if(diff===-1)return'昨天';
  const d=new Date(ts); return `${d.getMonth()+1}/${d.getDate()} 週${WD[d.getDay()]}`;
}
const fmtMD = ts => { const d=new Date(ts); return `${d.getMonth()+1}/${d.getDate()}`; };
const fmtTime = m => `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const fmtFull = t => t.due==null?'':fmtDue(t.due)+(t.dueEnd!=null?'–'+fmtMD(t.dueEnd):'')+(t.time!=null?' '+fmtTime(t.time):'');
const fmtDur = m => m<60?`${m}m`:`${+(m/60).toFixed(1)}h`;
const toInput = ts => { if(ts==null)return''; const d=new Date(ts); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const fromInput = v => v?startOfDay(new Date(v+'T00:00')):null;
/* 「哪天做」優先，沒排就看截止日 */
const when = t => t.plan ?? t.due;
const whenEnd = t => t.plan ?? t.dueEnd ?? t.due;
const isOverdue = t => !t.done && whenEnd(t)!=null && whenEnd(t)<todayTs();
const REP_LABEL = { daily:'每天', weekly:'每週', monthly:'每月' };
function advance(due, repeat){
  if(repeat==='daily')   return due+dayMs;
  if(repeat==='weekly')  return due+7*dayMs;
  if(repeat==='monthly'){ const d=new Date(due); d.setMonth(d.getMonth()+1); return startOfDay(d); }
  return null;
}
function cnum(s){
  if(/^[0-9０-９]+$/.test(s)) return +s.replace(/[０-９]/g,c=>'０１２３４５６７８９'.indexOf(c));
  const M={零:0,一:1,二:2,兩:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10};
  if(s.length===1) return M[s]??NaN;
  if(s[0]==='十') return 10+(M[s[1]]??0);
  if(s[1]==='十') return M[s[0]]*10+(s[2]?M[s[2]]??0:0);
  return NaN;
}
const NUM='0-9０-９一二兩三四五六七八九十';

/* ===================== 智慧解析 ===================== */
function parse(raw){
  let text=' '+raw.trim()+' ';
  const r={title:'',due:null,time:null,pri:false,repeat:null,tags:[],duration:null,goal:null};
  text=text.replace(/#(\S+)/g,(m,w)=>{r.tags.push(w);return' ';});
  text=text.replace(/@(\S+)/g,(m,w)=>{const g=findGoal(w);if(g){r.goal=g.id;return' ';}return m;});
  if(/[!！]/.test(text)){r.pri=true;text=text.replace(/[!！]+/g,' ');}

  // 重複（先抓，保留週幾讓日期規則處理）
  if(/每天|每日/.test(text)){ r.repeat='daily'; text=text.replace(/每天|每日/,'今天'); }
  else if(/每個?月/.test(text)){ r.repeat='monthly'; text=text.replace(/每個?/g,' '); }
  else if(/每(週|周|星期|禮拜)/.test(text)){ r.repeat='weekly'; text=text.replace(/每/g,' '); }

  const now=new Date(), dow=now.getDay();
  const wdIdx=c=>WD.indexOf(c==='天'?'日':c);
  const nextWeekDay=(target,weeksAhead)=>{ let dToMon=(8-(dow===0?7:dow))%7; if(dToMon===0)dToMon=7; return todayTs()+(dToMon+(weeksAhead-1)*7+(target+6)%7)*dayMs; };

  let m=text.match(new RegExp(`(半|[${NUM}]{1,3})\\s*(?:個)?(小時|鐘頭|分鐘)[後后]`));
  if(m){ const n=m[1]==='半'?0.5:cnum(m[1]); if(!isNaN(n)){ const delta=m[2]==='分鐘'?n:n*60; let total=now.getHours()*60+now.getMinutes()+Math.round(delta); let off=0; while(total>=1440){total-=1440;off++;} r.due=todayTs()+off*dayMs; r.time=total; text=text.replace(m[0],' '); } }

  // 預估時間：2h、1.5小時、30m、45分鐘、半小時（後面沒有「後」才算）
  let dm=text.match(/(\d+(?:\.\d+)?)\s*(?:hrs|hr|h|個?小時|個?鐘頭)(?![a-zA-Z後后])/);
  if(dm){ r.duration=Math.round(parseFloat(dm[1])*60); text=text.replace(dm[0],' '); }
  else if((dm=text.match(/半個?小時(?![後后])/))){ r.duration=30; text=text.replace(dm[0],' '); }
  else if((dm=text.match(/(\d+)\s*(?:mins|min|m|分鐘)(?![a-zA-Z後后])/))){ r.duration=+dm[1]; text=text.replace(dm[0],' '); }

  if(r.due==null){
    const rules=[
      [new RegExp(`下下(?:週|周|星期|禮拜)([一二三四五六日天])`),m=>nextWeekDay(wdIdx(m[1]),2)],
      [new RegExp(`下(?:週|周|星期|禮拜)([一二三四五六日天])`),m=>nextWeekDay(wdIdx(m[1]),1)],
      [new RegExp(`(?:週|周|星期|禮拜)([一二三四五六日天])`),m=>{let diff=(wdIdx(m[1])-dow+7)%7;if(diff===0)diff=7;return todayTs()+diff*dayMs;}],
      [/下週末|下周末/,()=>nextWeekDay(6,1)],
      [/週末|周末/,()=>todayTs()+((6-dow+7)%7)*dayMs],
      [/下下個?月底/,()=>startOfDay(new Date(now.getFullYear(),now.getMonth()+3,0))],
      [/下個?月底/,()=>startOfDay(new Date(now.getFullYear(),now.getMonth()+2,0))],
      [/月底/,()=>startOfDay(new Date(now.getFullYear(),now.getMonth()+1,0))],
      [new RegExp(`下下個?月([${NUM}]{1,3})[號日]`),m=>{const n=cnum(m[1]);return n?startOfDay(new Date(now.getFullYear(),now.getMonth()+2,n)):null;}],
      [new RegExp(`下個?月([${NUM}]{1,3})[號日]`),m=>{const n=cnum(m[1]);return n?startOfDay(new Date(now.getFullYear(),now.getMonth()+1,n)):null;}],
      [new RegExp(`明年([${NUM}]{1,3})月([${NUM}]{1,3})[日號]?`),m=>{const mo=cnum(m[1]),da=cnum(m[2]);return(mo&&da)?startOfDay(new Date(now.getFullYear()+1,mo-1,da)):null;}],
      [new RegExp(`([${NUM}]{1,3})月([${NUM}]{1,3})[日號]?`),m=>{const mo=cnum(m[1]),da=cnum(m[2]);if(!mo||!da)return null;let d=new Date(now.getFullYear(),mo-1,da);if(startOfDay(d)<todayTs()-30*dayMs)d.setFullYear(d.getFullYear()+1);return startOfDay(d);}],
      [/(20\d{2})[\/\-](\d{1,2})[\/\-](\d{1,2})/,m=>startOfDay(new Date(+m[1],+m[2]-1,+m[3]))],
      [/(\d{1,2})\/(\d{1,2})/,m=>{let d=new Date(now.getFullYear(),+m[1]-1,+m[2]);if(startOfDay(d)<todayTs()-30*dayMs)d.setFullYear(d.getFullYear()+1);return startOfDay(d);}],
      [new RegExp(`(?:這個?月)?([${NUM}]{1,3})[號](?![${NUM}])`),m=>{const n=cnum(m[1]);if(!n||n>31)return null;let ts=startOfDay(new Date(now.getFullYear(),now.getMonth(),n));if(ts<todayTs())ts=startOfDay(new Date(now.getFullYear(),now.getMonth()+1,n));return ts;}],
      [new RegExp(`([${NUM}]{1,3})天[後后]`),m=>{const n=cnum(m[1]);return n?todayTs()+n*dayMs:null;}],
      [/大後天/,()=>todayTs()+3*dayMs],[/後天/,()=>todayTs()+2*dayMs],
      [/明天|明早|明晚/,()=>todayTs()+dayMs],[/今天|今晚|今早/,()=>todayTs()],
    ];
    for(const [re,fn] of rules){ const mm=text.match(re); if(mm){ const ts=fn(mm); if(ts!=null){ r.due=ts; let rep=' '; if(/晚$/.test(mm[0]))rep=' 晚上'; if(/早$/.test(mm[0]))rep=' 早上'; text=text.replace(re,rep); break; } } }
  }
  // 每月/每週沒指定日 → 預設今天起算
  if(r.repeat&&r.due==null) r.due=todayTs();

  const pm2=text.match(/凌晨|清晨|一早|早上|上午|中午|下午|傍晚|晚上|晚間|深夜/);
  const period=pm2?pm2[0]:null;
  const isPM=p=>/中午|下午|傍晚|晚上|晚間|深夜/.test(p);
  if(r.time==null){
    let tm=text.match(/(?<![\d\/.])([01]?\d|2[0-3]):([0-5]\d)(?!\d)/);
    if(tm){ let h=+tm[1]; if(period&&isPM(period)&&h<12)h+=12; r.time=h*60+(+tm[2]); text=text.replace(tm[0],' '); }
    else if((tm=text.match(/(\d{1,2})\s*(am|pm|AM|PM)/))){ let h=+tm[1]%12; if(/pm/i.test(tm[2]))h+=12; r.time=h*60; text=text.replace(tm[0],' '); }
    else if((tm=text.match(new RegExp(`([${NUM}]{1,3})\\s*[點:：時]\\s*(半|[${NUM}]{1,3}\\s*分)?`)))){ let h=cnum(tm[1]); if(!isNaN(h)&&h<=24){ let mi=0; if(tm[2]==='半')mi=30; else if(tm[2]){const n=cnum(tm[2].replace(/分|\s/g,''));if(!isNaN(n))mi=n;} if(period&&isPM(period)&&h<12)h+=12; if(period&&/凌晨|清晨|深夜/.test(period)&&h===12)h=0; r.time=(h%24)*60+mi; text=text.replace(tm[0],' '); } }
    else if(period){ const def={凌晨:360,清晨:360,一早:480,早上:540,上午:600,中午:720,下午:900,傍晚:1080,晚上:1260,晚間:1260,深夜:1380}; r.time=def[period]; }
  }
  if(period) text=text.replace(period,' ');
  if(r.time!=null&&r.due==null) r.due=todayTs();
  r.title=text.replace(/\s+/g,' ').trim();
  return r;
}

const $hint=document.getElementById('parse-hint');
document.getElementById('input').addEventListener('input',e=>{
  const v=e.target.value.trim();
  if(!v){$hint.textContent='';return;}
  const p=parse(v); const bits=[];
  if(p.repeat) bits.push(`<b>${REP_LABEL[p.repeat]}</b>`);
  if(p.due!=null) bits.push(`<b>${fmtDue(p.due)}${p.time!=null?' '+fmtTime(p.time):''}</b>`);
  if(p.duration) bits.push(`<b>⏱ ${fmtDur(p.duration)}</b>`);
  if(p.goal){ const g=goalById(p.goal); if(g) bits.push(`<b>${esc(g.emoji||'🎯')} ${esc(shortTitle(g))}</b>`); }
  if(p.tags.length) bits.push(p.tags.map(t=>'#'+esc(t)).join(' '));
  if(p.pri) bits.push('<b>重要</b>');
  $hint.innerHTML=bits.length?'將記為：'+bits.join(' ・ '):'';
});

/* ===================== 標籤 ===================== */
const liveTags = () => tags.filter(t=>!t.del);
const tagUse = name => tasks.filter(t=>!t.deleted&&(t.tags||[]).includes(name)).length;
const liveTagsSorted = () => [...liveTags()].sort((a,b)=>tagUse(b.name)-tagUse(a.name));
const safeColor=value=>typeof value==='string'&&/^#[0-9a-fA-F]{6}$/.test(value)?value:'#475569';
function tagColor(name){ const t=tags.find(x=>x.name===name&&!x.del); if(t)return safeColor(t.color); let h=0; for(const c of name)h=(h*31+c.charCodeAt(0))>>>0; return TAG_COLORS[h%TAG_COLORS.length]; }
async function ensureTag(name,color){
  name=name.trim().replace(/^#/,''); if(!name)return;
  const exist=tags.find(t=>t.name===name);
  if(exist){ if(exist.del){exist.del=false;exist.upd=Date.now();if(color)exist.color=color;} else return; }
  else tags.push({name,color:color||tagColor(name),del:false,upd:Date.now()});
  await Local.set('tags',tags); queuePush(tagsRow());
}
async function deleteTag(name){
  const t=tags.find(x=>x.name===name); if(!t)return;
  t.del=true; t.upd=Date.now();
  for(const task of tasks){ if(task.tags&&task.tags.includes(name)){ task.tags=task.tags.filter(n=>n!==name); task.updated=Date.now(); queuePush(taskRow(task)); } }
  composer.tags.delete(name); if(filter===name)filter='all';
  await Local.set('tags',tags); await Local.set('tasks',tasks); queuePush(tagsRow());
}
const itemColor = t => (t.tags&&t.tags.length)?tagColor(t.tags[0]):'#C9CDD8';

/* ===================== 目標 ===================== */
const liveGoals = () => goals.filter(g=>!g.deleted);
const shortTitle = g => g.title.split(/[（(]/)[0].trim()||g.title;
const goalById = id => id?goals.find(g=>g.id===id&&!g.deleted)||null:null;
function findGoal(w){ w=w.toLowerCase(); return liveGoals().find(g=>g.title.toLowerCase().includes(w))||null; }
function goalStats(g){
  const ts=alive().filter(t=>t.goalId===g.id); const st=g.steps||[];
  const total=ts.length+st.length, done=ts.filter(t=>t.done).length+st.filter(s=>s.done).length;
  const next=ts.filter(t=>!t.done&&t.due!=null&&(t.dueEnd??t.due)>=todayTs()).sort((a,b)=>a.due-b.due)[0]||null;
  return {ts,total,done,next};
}
function newGoal(title,emoji){ const now=Date.now(); return {id:'g'+now+Math.random().toString(36).slice(2,5),emoji:emoji||'🎯',title,next:'',steps:[],note:'',link:'',created:now,updated:now,deleted:false}; }
async function persistGoal(g){ await Local.set('goals',goals); queuePush(goalRow(g)); }
const goalTimers={};
function persistGoalSoon(g){ clearTimeout(goalTimers[g.id]); goalTimers[g.id]=setTimeout(()=>persistGoal(g),600); }
let memoTimer=null;
function saveMemoSoon(){ clearTimeout(memoTimer); memoTimer=setTimeout(async()=>{ await Local.set('memo',memo); queuePush(memoRow()); },700); }

/* ===================== 心情 ===================== */
const moodOf = ts => moods[ts]&&moods[ts].v ? MOODS[moods[ts].v-1] : '';
function renderMood(){
  const cur=(moods[focusTs]&&moods[focusTs].v)||0;
  document.getElementById('mood-row').innerHTML=`<span>${focusTs===todayTs()?'今天的心情':'這天的心情'}</span>`+MOODS.map((x,i)=>`<button class="mood ${cur===i+1?'on':''}" data-mood="${i+1}" aria-label="心情 ${i+1}">${x}</button>`).join('');
}
document.getElementById('mood-row').addEventListener('click',async e=>{
  const b=e.target.closest('[data-mood]'); if(!b)return;
  const v=+b.dataset.mood, m=moods[focusTs]||{}, cur=m.v||0;
  moods[focusTs]={...m,v:cur===v?0:v,upd:Date.now()}; buzz(8); render();
  await Local.set('moods',moods); queuePush(moodsRow());
});
/* ===================== 共用 ===================== */
const esc = s => String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const safeUrl = u => /^https?:\/\//i.test(String(u||'').trim())?String(u).trim():'';
const alive = () => tasks.filter(t=>!t.deleted);
const matchTag = (t,f) => f==='all'||(t.tags||[]).includes(f);
const sortDay = (a,b)=>(a.done-b.done)||(b.pri-a.pri)||((a.time??9999)-(b.time??9999))||(a.created-b.created);
const sortDue = (a,b)=>(b.pri-a.pri)||((a.due??9e15)-(b.due??9e15))||((a.time??9999)-(b.time??9999))||(a.created-b.created);
const sortWhen = (a,b)=>((when(a)??9e15)-(when(b)??9e15))||sortDue(a,b);
/* 重複的事：下一次排在今天或之後，逾期很久才完成也不會堆一串 */
function spawnNext(t){
  if(!t.repeat||t.due==null||t.spawned)return null;
  t.spawned=true;
  let nd=advance(t.due,t.repeat), guard=0;
  while(nd<todayTs()&&guard++<500)nd=advance(nd,t.repeat);
  const clone=blankTask({ title:t.title, due:nd, time:t.time, pri:t.pri, repeat:t.repeat, tags:[...(t.tags||[])],
    duration:t.duration, goalId:t.goalId, note:t.note||'', link:t.link||'', checks:(t.checks||[]).map(c=>({...c,done:false})) });
  tasks.unshift(clone); queuePush(taskRow(clone));
  return clone;
}

function itemHTML(t,drag){
  const late=t.due!=null&&(t.dueEnd??t.due)<todayTs()&&!t.done;
  const planLate=!t.done&&t.plan!=null&&t.plan<todayTs();
  const showPlan=t.plan!=null&&t.plan!==t.due;
  const g=goalById(t.goalId); const ck=t.checks||[]; const ckDone=ck.filter(c=>c.done).length;
  const link=safeUrl(t.link), run=t.done?null:timers.find(x=>x.taskId===t.id);
  return `
  <div class="item ${t.done?'done':''} ${t.id===lastAddedId?'new':''} ${run?'timing':''}" data-id="${esc(t.id)}" style="--cat:${itemColor(t)}"${drag?' draggable="true"':''}>
    <button class="tick" aria-label="${t.done?'標記未完成':'標記完成'}"></button>
    <div class="body" title="點一下編輯">
      <div class="title"><span>${esc(t.title)}</span></div>
      <div class="meta">
        ${g?`<span class="tag goal">${esc(g.emoji||'🎯')} ${esc(shortTitle(g))}</span>`:''}
        ${(t.tags||[]).map(n=>`<span class="tag user" style="background:${tagColor(n)}">#${esc(n)}</span>`).join('')}
        ${t.repeat?`<span class="tag rep">🔁 ${REP_LABEL[t.repeat]}</span>`:''}
        ${showPlan?`<span class="tag plan ${planLate?'late':''}">🗓 ${fmtDue(t.plan)}做</span>`:''}
        ${t.due!=null?`<span class="tag due ${late?'late':''}">${showPlan?'⏰ ':''}${fmtFull(t)}</span>`:''}
        ${t.duration?`<span class="tag dur">⏱ ${fmtDur(t.duration)}</span>`:''}
        ${run?`<span class="tag timing">⏺ <span class="tclock" data-start="${run.startMs}">${clockText(run)}</span></span>`:''}
        ${ck.length?`<span class="tag chk ${ckDone===ck.length?'full':''}">☑ ${ckDone}/${ck.length}</span>`:''}
        ${t.pri?`<span class="tag pri">重要</span>`:''}
        ${t.note?`<span class="tag note" title="${esc(t.note)}">📝</span>`:''}
        ${link?`<a class="tag lnk" href="${esc(link)}" target="_blank" rel="noopener" title="開啟連結">🔗</a>`:''}
      </div>
      ${isOverdue(t)?`<button class="snooze" data-snooze="${esc(t.id)}">${late?'順延到今天':'改排今天'} →</button>`:''}
    </div>
    <button class="del" aria-label="刪除">×</button>
  </div>`;
}
function miniHTML(t){
  const g=goalById(t.goalId);
  const bits=[t.time!=null?fmtTime(t.time):'', t.duration?'⏱'+fmtDur(t.duration):'', t.plan!=null&&t.due!=null&&t.plan!==t.due?'⏰'+fmtMD(t.due):'', isOverdue(t)&&t.due!=null?'逾期 '+fmtMD(t.due):''].filter(Boolean).join(' ・ ');
  return `<div class="mini ${t.done?'done':''} ${isOverdue(t)?'late':''}" data-id="${esc(t.id)}" style="--cat:${itemColor(t)}"${isDesktop()?' draggable="true"':''}><button class="tick" aria-label="${t.done?'標記未完成':'標記完成'}"></button><div class="body"><div class="title"><span>${g?esc(g.emoji||'🎯')+' ':''}${esc(t.title)}</span></div>${bits?`<div class="mmeta">${bits}</div>`:''}</div></div>`;
}
function groupHTML(key,title,arr,cls='',fold=true,alwaysFold=false,extra=''){
  const canFold=fold&&(alwaysFold||arr.length>5); const open=!canFold||openGroups.has(key);
  return `<section class="group ${cls}"><h2${canFold?` class="fold" data-fold="${key}"`:''}>${title} ・ ${arr.length}${canFold?` ${open?'▾':'▸ 點開'}`:''}</h2>${extra}${open?arr.map(t=>itemHTML(t)).join(''):''}</section>`;
}
const QUOTES=['「先完成，再完美。」','「小步前進也是前進。」','「今天的努力，是明天的禮物。」','「做就對了。」','「你能搞定的。」'];
const emptyHTML = (msg,icon='🌤️') => `<div class="empty"><span class="sp"><span class="big">${icon}</span><i style="left:-16px;top:4px">✦</i><i style="right:-14px;top:-4px;animation-delay:.6s">✦</i><i style="right:-20px;bottom:4px;animation-delay:1.2s">✧</i></span><br>${msg}<div class="quote">${QUOTES[Math.floor(Math.random()*QUOTES.length)]}</div></div>`;

function streak(){
  const days=new Set(alive().filter(t=>t.done&&t.doneAt!=null).map(t=>t.doneAt));
  let n=0,d=todayTs(); if(!days.has(d))d-=dayMs;
  while(days.has(d)){n++;d-=dayMs;} return n;
}

/* ===================== 焦點面板 ===================== */
function renderFocus(){
  if(focusTs==null)focusTs=todayTs();
  const isToday=focusTs===todayTs();
  const d=new Date(focusTs), h=new Date().getHours();
  const greet=h<5?'夜深了，早點休息 🌙':h<11?'早安！☀️':h<14?'午安！':h<18?'下午好！':'晚安 🌙';
  document.getElementById('focus-date').textContent=isToday?`今天 ・ ${d.getMonth()+1}月${d.getDate()}日`:`${d.getMonth()+1}月${d.getDate()}日 週${WD[d.getDay()]}`;
  document.getElementById('focus-sub').textContent=isToday?`週${WD[d.getDay()]}，${greet}`:'從日曆選的日子，輸入會直接記到這天';
  document.getElementById('btn-back-today').style.display=isToday?'none':'';
  const dueList=alive().filter(t=>when(t)===focusTs);
  const doneN=dueList.filter(t=>t.done).length;
  document.getElementById('progress-n').textContent=dueList.length?`${doneN} / ${dueList.length}`:'尚無安排';
  document.getElementById('progress-fill').style.width=dueList.length?(doneN/dueList.length*100)+'%':'0%';
  const mins=dueList.filter(t=>!t.done).reduce((s,t)=>s+(t.duration||0),0);
  document.getElementById('load').textContent=mins?`・ 預估 ${fmtDur(mins)}`:'';
  const st=streak();
  document.getElementById('streak').textContent=st>0?`🔥 連續 ${st} 天`:'';
  renderMood();
  const pending=dueList.filter(t=>!t.done).sort(sortDay);
  const doneList=alive().filter(t=>t.done&&(when(t)===focusTs||t.doneAt===focusTs)).sort((a,b)=>b.updated-a.updated);
  let html='';
  if(isToday){ const overdue=alive().filter(isOverdue).sort(sortWhen); if(overdue.length)html+=groupHTML('overdue','已逾期／延宕',overdue,'overdue'); }
  html+=`<section class="group"><h2>${isToday?'今天':'當天待辦'}</h2>${pending.length?pending.map(t=>itemHTML(t)).join(''):(doneList.length?`<div class="empty" style="padding:18px">這天的事都完成了 ✨</div>`:emptyHTML('還沒有安排，從輸入框記一筆吧'))}</section>`;
  if(isToday){ const noDate=alive().filter(t=>!t.done&&when(t)==null).sort(sortDue); if(noDate.length)html+=groupHTML('nodate','未排程',noDate); }
  // 完成的事預設收起來，要取消勾選時再點開
  if(doneList.length)html+=groupHTML('done','已完成',doneList,'',true,true);
  document.getElementById('focus-list').innerHTML=html;
}

/* 備份提醒：超過一週沒備份，⚙ 會出現小紅點，「回顧」頁上方也會提醒 */
function needBackup(){
  if(alive().length+liveLogs().length<5)return false;
  const now=Date.now();
  if(Cloud.enabled&&lastSyncOk&&now-lastSyncOk<3*dayMs)return false;   // 同步正常就不用提醒
  if(now<backupSnooze)return false;
  const base=lastBackup||Math.min(now,...tasks.map(t=>t.created||now));
  return now-base>=7*dayMs;
}
/* 週日傍晚看這週、週一早上看上週；「回顧」分頁會出現小圓點 */
function nudgeWeek(){ const n=new Date(), dow=n.getDay(), h=n.getHours(); return dow===0&&h>=17?mondayOf(todayTs()):dow===1&&h<12?mondayOf(todayTs())-7*dayMs:null; }
function reviewNudge(){
  const ws=nudgeWeek(); if(ws==null||ws===reviewSeen)return null;
  const we=ws+6*dayMs;
  return alive().some(t=>t.done&&t.doneAt>=ws&&t.doneAt<=we)||liveLogs().some(l=>l.day>=ws&&l.day<=we)?ws:null;
}
/* 倒數：重要的事、考試、多天行程，90 天內 */
function countdownItems(){
  const t0=todayTs();
  return alive().filter(t=>!t.done&&t.due!=null&&t.due>=t0&&t.due-t0<=90*dayMs&&(t.pri||(t.tags||[]).includes('考試')||t.dueEnd!=null))
    .sort((a,b)=>a.due-b.due||sortDue(a,b)).slice(0,8);
}
/* 切到「本週」或「回顧」時決定看哪一週；有回顧提醒就直接看那週 */
function prepView(){
  if(view==='week')weekTs=weekTs??mondayOf(focusTs??todayTs());
  if(view==='review'){ const nw=reviewNudge(); reviewTs=nw??reviewTs??mondayOf(todayTs()); }
}
/* ===================== 週計畫 ===================== */
function renderWeek(){
  if(weekTs==null)weekTs=mondayOf(focusTs??todayTs());
  document.getElementById('week-title').textContent=`${fmtMD(weekTs)} – ${fmtMD(weekTs+6*dayMs)}`;
  document.getElementById('week-this').style.display=weekTs===mondayOf(todayTs())?'none':'';
  const tray=alive().filter(t=>!t.done&&(when(t)==null||isOverdue(t))).sort((a,b)=>(isOverdue(b)-isOverdue(a))||sortWhen(a,b));
  const canFold=tray.length>8, trayOpen=!canFold||openGroups.has('tray');
  let html=`<section class="tray dz" data-ts=""><h3${canFold?' class="fold" data-fold="tray"':''}>📥 待排入（未排程＋逾期）・ ${tray.length}${canFold?` ${trayOpen?'▾':'▸ 點開'}`:''}<span class="hint">${isDesktop()?'把卡片拖到某一天，就排進那天做':'點卡片可設定「哪天做」'}</span></h3>${trayOpen&&tray.length?`<div class="tray-list">${tray.map(miniHTML).join('')}</div>`:''}</section><div class="week-grid">`;
  for(let i=0;i<7;i++){
    const ts=weekTs+i*dayMs; const all=alive().filter(t=>when(t)===ts);
    const pend=all.filter(t=>!t.done).sort(sortDay), doneN=all.length-pend.length; const mins=pend.reduce((s,t)=>s+(t.duration||0),0);
    html+=`<section class="day dz ${ts===todayTs()?'today':''} ${mins>360?'heavy':''}" data-ts="${ts}"><header class="day-head" data-goday="${ts}" title="打開這天"><b>週${'一二三四五六日'[i]} ${fmtMD(ts)}</b><span class="dmood">${moodOf(ts)}</span><span class="dsum">${[pend.length?pend.length+' 件':'',mins?fmtDur(mins):'',doneN?'✓'+doneN:'',logMins(ts)?'🕒'+fmtHM(logMins(ts)):''].filter(Boolean).join(' ・ ')}</span></header><div class="day-list">${pend.map(miniHTML).join('')||`<div class="day-empty">${doneN?'都完成了 ✨':'—'}</div>`}</div></section>`;
  }
  document.getElementById('week-board').innerHTML=html+'</div>';
}
document.getElementById('week-prev').addEventListener('click',()=>{weekTs-=7*dayMs;revealNext=true;render();});
document.getElementById('week-next').addEventListener('click',()=>{weekTs+=7*dayMs;revealNext=true;render();});
document.getElementById('week-this').addEventListener('click',()=>{weekTs=mondayOf(todayTs());revealNext=true;render();});
document.getElementById('week-board').addEventListener('click',e=>{
  const o=e.target.closest('[data-open]'); if(o){ const t=tasks.find(x=>x.id===o.dataset.open); if(t)openModal('edit',t); return; }
  const h=e.target.closest('[data-goday]'); if(!h)return;
  focusTs=+h.dataset.goday; view='today'; revealNext=true; render(); scrollTo({top:0});
});

/* ===================== 回顧（獨立分頁） ===================== */
const WDM='一二三四五六日';
/* 單一數列的直條圖：每天一根，只標最高和今天，其餘看提示 */
function colChart(days,vals,fmt,cls){
  const max=Math.max(...vals,1), hi=Math.max(...vals), t0=todayTs(), plot=92;
  return `<div class="cols ${cls}">${vals.map((v,i)=>{ const ts=days[i], lab=`週${WDM[i]} ${fmtMD(ts)}`, show=v&&(v===hi||ts===t0);
    return `<div class="col${v?'':' zero'}" tabindex="0" data-tip-v="${esc(fmt(v))}" data-tip-l="${lab}" aria-label="${lab}：${esc(fmt(v))}"><span class="v">${show?esc(fmt(v)):''}</span><span class="b" style="height:${v?Math.max(4,Math.round(v/max*plot)):2}px"></span></div>`; }).join('')}</div>`;
}
function xLabels(days,withMood){ const t0=todayTs(); return `<div class="xlab">${days.map((ts,i)=>`<span class="${ts===t0?'now':''}">${WDM[i]}${withMood?`<span class="m">${moodOf(ts)}</span>`:''}</span>`).join('')}</div>`; }
function renderReviewTab(){
  if(reviewTs==null)reviewTs=mondayOf(todayTs());
  const ws=reviewTs, t0=todayTs(), isCur=ws===mondayOf(t0);
  document.getElementById('review-title').textContent=`${fmtMD(ws)} – ${fmtMD(ws+6*dayMs)}`;
  document.getElementById('review-sub').textContent=isCur?'這週過得如何？':ws<mondayOf(t0)?'回頭看看那一週':'還沒到的一週';
  document.getElementById('review-this').style.display=isCur?'none':'';
  if(nudgeWeek()===ws&&reviewSeen!==ws){ reviewSeen=ws; Local.set('review-seen',ws); }
  // 上方是「今天」相關的：備份提醒、今天的一句話、倒數、逾期整理（不管看哪一週都一樣）
  let top='';
  if(needBackup()){ const n=lastBackup?Math.floor((Date.now()-lastBackup)/dayMs):null; top+=`<div class="banner"><span>💾 ${n!=null?`上次備份是 ${n} 天前`:'還沒有備份過'}。資料只存在這台裝置，備份一份比較安心。</span><button class="primary" data-bk="now">立即備份</button><button data-bk="later">晚點</button></div>`; }
  const tm=moods[t0]||{};
  top+=`<div class="rv-card"><h3>📝 今天的一句話 ${tm.v?MOODS[tm.v-1]:''}</h3><input id="diary" maxlength="80" enterkeyhint="done" autocomplete="off" placeholder="${tm.v?'用一句話記下今天（可不填）':'可以先在「今天」按個心情，再來寫一句話'}" value="${esc(tm.note||'')}"></div>`;
  const cds=countdownItems();
  if(cds.length)top+=`<div class="rv-card"><h3>⏳ 倒數</h3><div id="countdown">${cds.map(t=>{ const n=Math.round((t.due-t0)/dayMs); return `<button class="cd ${n<=2?'hot':n<=7?'warm':''}" data-cd="${esc(t.id)}" style="--c:${itemColor(t)}" title="${esc(t.title)}（${esc(fmtFull(t))}）"><i></i><b>${n===0?'今天':n===1?'明天':'D-'+n}</b><span>${esc(t.title)}</span></button>`; }).join('')}</div></div>`;
  const od=alive().filter(isOverdue).length;
  if(od)top+=`<button class="triage-btn" data-triage>🧹 有 ${od} 件逾期，一次整理</button>`;
  document.getElementById('review-board').innerHTML=top+reviewWeekHTML(ws);
}
function reviewWeekHTML(ws){
  const we=ws+6*dayMs, t0=todayTs(), days=[...Array(7)].map((_,i)=>ws+i*dayMs);
  const doneIn=(a,b)=>alive().filter(t=>t.done&&t.doneAt!=null&&t.doneAt>=a&&t.doneAt<=b);
  const isCur=ws===mondayOf(t0), vs=isCur?'上週同期':'上週';   // 這週還沒過完，就跟上週同一段時間比
  const doneW=doneIn(ws,we), doneP=doneIn(ws-7*dayMs,isCur?t0-7*dayMs:ws-dayMs);
  const perDay=days.map(ts=>doneW.filter(t=>t.doneAt===ts).length);
  const minDay=days.map(ts=>logMins(ts));
  const minW=minDay.reduce((s,x)=>s+x,0), minP=days.filter(ts=>!isCur||ts<=t0).reduce((s,ts)=>s+logMins(ts-7*dayMs),0);
  const mv=days.map(ts=>(moods[ts]&&moods[ts].v)||0).filter(Boolean);
  const avg=mv.length?Math.round(mv.reduce((s,x)=>s+x,0)/mv.length):0;
  const delta=(a,b,u)=>{ if(!a&&!b)return '<div class="dl">—</div>'; const df=a-b; return df>0?`<div class="dl up">比${vs}多 ${u(df)}</div>`:df<0?`<div class="dl">比${vs}少 ${u(-df)}</div>`:`<div class="dl">跟${vs}一樣</div>`; };
  let html=`<div class="rv-sec">📊 ${isCur?'這週':'那週'}的紀錄</div><div class="kpis">
    <div class="kpi"><div class="lb">完成的事</div><div class="vl">${doneW.length} <small>件</small></div>${delta(doneW.length,doneP.length,n=>n+' 件')}</div>
    <div class="kpi"><div class="lb">記錄的時間</div><div class="vl">${minW?fmtHM(minW):'0'}</div>${delta(minW,minP,fmtHM)}</div>
    <div class="kpi"><div class="lb">連續完成</div><div class="vl">${streak()} <small>天</small></div><div class="dl">${isCur?'到今天為止':'目前的紀錄'}</div></div>
    <div class="kpi"><div class="lb">平均心情</div><div class="vl">${avg?MOODS[avg-1]:'—'}</div><div class="dl">${mv.length?`記了 ${mv.length} 天`:'這週還沒記'}</div></div>
  </div><div class="rv">`;
  html+=`<div class="rv-card"><h3>每天完成幾件</h3>${colChart(days,perDay,n=>n+' 件','')}${xLabels(days,true)}</div>`;
  html+=`<div class="rv-card"><h3>每天記錄的時間</h3>${colChart(days,minDay,m=>m?fmtHM(m):'0','t')}${xLabels(days,false)}</div>`;
  // 時間花在哪（依標籤）
  const bt={}; for(const l of liveLogs())if(l.day>=ws&&l.day<=we){ const k=l.tag||''; bt[k]=(bt[k]||0)+(l.end-l.start); }
  const rows=Object.entries(bt).sort((a,b)=>b[1]-a[1]), mx=rows.length?rows[0][1]:1;
  html+=`<div class="rv-card"><h3>時間花在哪</h3>${rows.length?`<div class="hbars">${rows.map(([k,m])=>`<div class="hr" style="--c:${k?tagColor(k):'#94A3B8'}"><span class="nm"><i></i>${k?'#'+esc(k):'未分類'}</span><span class="track"><span class="tr" style="width:${Math.max(3,m/mx*100)}%"></span></span><span class="vv">${fmtHM(m)}</span></div>`).join('')}</div>`:'<p class="rv-empty">這週還沒有時間紀錄。到「計時」記一筆，這裡就會畫出來。</p>'}</div>`;
  // 最近 12 週熱力圖（到這週為止）
  const hs=ws-11*7*dayMs, cnt={};
  for(const t of alive())if(t.done&&t.doneAt!=null&&t.doneAt>=hs&&t.doneAt<=we)cnt[t.doneAt]=(cnt[t.doneAt]||0)+1;
  const lv=n=>n===0?0:n===1?1:n<=3?2:n<=5?3:4;
  let cells=''; for(let i=0;i<84;i++){ const ts=hs+i*dayMs; if(ts>t0){ cells+='<i class="lf"></i>'; continue; } const n=cnt[ts]||0; cells+=`<i class="l${lv(n)}" data-tip-v="${n} 件" data-tip-l="${fmtMD(ts)} 週${WD[new Date(ts).getDay()]}"></i>`; }
  html+=`<div class="rv-card"><h3>最近 12 週完成熱力圖</h3><div class="heat-wrap"><div class="heat-days"><span>一</span><span></span><span>三</span><span></span><span>五</span><span></span><span>日</span></div><div class="heat" role="img" aria-label="最近 12 週每天完成的件數">${cells}</div></div><div class="legend-h">少 <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> 多</div></div>`;
  // 目標進展
  const gp=liveGoals().map(g=>{ const dn=alive().filter(t=>t.goalId===g.id&&t.done&&t.doneAt>=ws&&t.doneAt<=we).length, mn=goalMins(g,ws,we), st=goalStats(g); return {g,dn,mn,pct:st.total?Math.round(st.done/st.total*100):0}; }).filter(x=>x.dn||x.mn).sort((a,b)=>b.dn-a.dn||b.mn-a.mn);
  html+=`<div class="rv-card"><h3>目標進展</h3>${gp.length?gp.map(x=>`<div class="gp"><div class="gp-top"><span>${esc(x.g.emoji||'🎯')}</span><span class="gt">${esc(shortTitle(x.g))}</span><span class="gd">${[x.dn?`+${x.dn} 件`:'',x.mn?'🕒 '+fmtHM(x.mn):''].filter(Boolean).join(' ・ ')}</span></div><div class="gp-bar"><div class="bar"><div class="fill" style="width:${x.pct}%"></div></div><span>${x.pct}%</span></div></div>`).join(''):'<p class="rv-empty">這週還沒推進目標。挑一個目標，做一件小事就好。</p>'}</div>`;
  // 這週的一句話
  const notes=days.map((ts,i)=>({i,m:moods[ts]})).filter(x=>x.m&&x.m.note);
  if(notes.length)html+=`<div class="rv-card"><h3>這週的一句話</h3><div class="rv-list">${notes.map(x=>`<div class="rl"><span>${x.m.v?MOODS[x.m.v-1]:'📝'}</span><span>${esc(x.m.note)}</span><span class="rd">週${WDM[x.i]}</span></div>`).join('')}</div></div>`;
  // 這週完成的事
  const dl=[...doneW].sort((a,b)=>b.doneAt-a.doneAt||b.updated-a.updated), open=openGroups.has('rv-done'), show=open?dl:dl.slice(0,8);
  html+=`<div class="rv-card"><h3>這週完成的事 ・ ${dl.length}</h3>${dl.length?`<div class="rv-list">${show.map(t=>{ const g=goalById(t.goalId); return `<div class="rl" data-open="${esc(t.id)}"><span class="ck-dot" style="--c:${itemColor(t)}"></span><span>${g?esc(g.emoji||'🎯')+' ':''}${esc(t.title)}</span><span class="rd">${fmtMD(t.doneAt)}</span></div>`; }).join('')}</div>${dl.length>8?`<button class="rv-more" data-fold="rv-done">${open?'收起':`看全部 ${dl.length} 件`}</button>`:''}`:'<p class="rv-empty">這週還沒有完成的事。</p>'}</div>`;
  // 下週要注意
  const nx=alive().filter(t=>!t.done&&t.due!=null&&t.due>we&&t.due<=we+7*dayMs).sort(sortDue);
  html+=`<div class="rv-card"><h3>下週要注意 ・ ${nx.length}</h3>${nx.length?`<div class="rv-list">${nx.slice(0,8).map(t=>`<div class="rl" data-open="${esc(t.id)}"><span class="ck-dot" style="--c:${itemColor(t)}"></span><span>${esc(t.title)}${(t.tags||[]).includes('考試')?' <span class="tag pri">考試</span>':''}</span><span class="rd">${fmtDue(t.due)}</span></div>`).join('')}</div>${nx.length>8?`<p class="rv-empty" style="margin-top:6px">還有 ${nx.length-8} 件，到「清單」看全部。</p>`:''}`:'<p class="rv-empty">下週沒有截止的事，可以超前進度 ✨</p>'}</div>`;
  return html+'</div>';
}
const $rb=document.getElementById('review-board');
$rb.addEventListener('click',async e=>{
  const bk=e.target.closest('[data-bk]');
  if(bk){ if(bk.dataset.bk==='now'){ exportData(); showPraise('備份好了 💾'); } else { backupSnooze=Date.now()+3*dayMs; await Local.set('backup-snooze',backupSnooze); render(); } return; }
  if(e.target.closest('[data-triage]')){ openModal('triage'); return; }
  const cd=e.target.closest('[data-cd]'); if(cd){ const t=tasks.find(x=>x.id===cd.dataset.cd); if(t)openModal('edit',t); return; }
  const o=e.target.closest('[data-open]'); if(o){ const t=tasks.find(x=>x.id===o.dataset.open); if(t)openModal('edit',t); }
});
/* 今天的一句話：記憶體裡即時更新，存檔稍後一起做 */
let diaryTimer=null;
$rb.addEventListener('input',e=>{
  if(e.target.id!=='diary')return;
  const ts=todayTs(); moods[ts]={...(moods[ts]||{v:0}),note:e.target.value.trim(),upd:Date.now()};
  clearTimeout(diaryTimer); diaryTimer=setTimeout(async()=>{ await Local.set('moods',moods); queuePush(moodsRow()); },450);
});
$rb.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.id==='diary'){ e.preventDefault(); e.target.blur(); if(e.target.value.trim())showPraise('記下了 ✍️'); } });
document.getElementById('review-prev').addEventListener('click',()=>{ reviewTs-=7*dayMs; revealNext=true; render(); });
document.getElementById('review-next').addEventListener('click',()=>{ reviewTs+=7*dayMs; revealNext=true; render(); });
document.getElementById('review-this').addEventListener('click',()=>{ reviewTs=mondayOf(todayTs()); revealNext=true; render(); });
/* 圖表提示：滑過或聚焦時顯示數值（觸控點一下也會出現）；文字一律用 textContent */
const $tip=document.getElementById('tip');
function showTip(el){
  const v=el.dataset.tipV; if(v==null)return;
  const b=document.createElement('b'); b.textContent=v;
  const s=document.createElement('span'); s.textContent='　'+(el.dataset.tipL||'');
  $tip.replaceChildren(b,s);
  const anchor=el.querySelector('.b')||el, r=anchor.getBoundingClientRect();
  $tip.style.left=Math.min(innerWidth-70,Math.max(70,r.left+r.width/2))+'px'; $tip.style.top=Math.max(40,r.top)+'px';
  $tip.classList.add('show');
}
const hideTip=()=>$tip.classList.remove('show');
document.addEventListener('pointerover',e=>{ const el=e.target.closest&&e.target.closest('[data-tip-v]'); el?showTip(el):hideTip(); });
document.addEventListener('focusin',e=>{ const el=e.target.closest&&e.target.closest('[data-tip-v]'); if(el)showTip(el); });
document.addEventListener('focusout',hideTip);
addEventListener('scroll',hideTip,{passive:true});
/* ===================== 清單 ===================== */
function renderAll(){
  const fdef=[['all','全部'],...liveTagsSorted().map(t=>[t.name,'#'+t.name])];
  document.getElementById('filters').innerHTML=fdef.map(([k,label])=>{
    const n=alive().filter(t=>!t.done&&matchTag(t,k)).length;
    return `<button class="chip ${filter===k?'on':''}" data-f="${esc(k)}">${esc(label)}${n?` ${n}`:''}</button>`;
  }).join('');
  let shown=alive().filter(t=>!t.done&&matchTag(t,filter));
  if(searchQ)shown=shown.filter(t=>t.title.includes(searchQ)||(t.note||'').includes(searchQ)||(t.tags||[]).some(n=>n.includes(searchQ)));
  if(!shown.length){document.getElementById('all-list').innerHTML=emptyHTML(searchQ?'找不到符合的記錄':'這裡空空的，太強了吧 ✨',searchQ?'🔍':'🌤️');return;}
  const today=todayTs(); const g={overdue:[],today:[],soon:[],someday:[]};
  for(const t of shown){ if(t.due==null&&t.plan==null)g.someday.push(t); else if(isOverdue(t))g.overdue.push(t); else if(when(t)===today)g.today.push(t); else g.soon.push(t); }
  Object.values(g).forEach(a=>a.sort(sortDue));
  const names={overdue:'已逾期／延宕',today:'今天',soon:'即將到來',someday:'未排程'};
  document.getElementById('all-list').innerHTML=Object.keys(g).filter(k=>g[k].length).map(k=>groupHTML('l-'+k,names[k],g[k],k,false)).join('');
}

/* ===================== 目標面板 ===================== */
function renderGoals(){
  const gs=liveGoals();
  let html=`<div id="memo-card"><button class="memo-head" id="memo-toggle">📌 計畫中心筆記<span>${memoOpen?'收起 ▴':(memo.text?'展開 ▾':'寫點總覽 ▾')}</span></button>${memoOpen?`<textarea id="memo-text" placeholder="風險、里程碑、Roadmap、每週回顧…">${esc(memo.text)}</textarea>`:''}</div>`;
  html+=gs.map(g=>{
    const st=goalStats(g); const pct=st.total?Math.round(st.done/st.total*100):0;
    return `<div class="goal-card" data-gid="${esc(g.id)}"><div class="g-top"><span class="g-emoji">${esc(g.emoji||'🎯')}</span><div class="g-title">${esc(g.title)}</div><span class="g-pct">${pct}%</span></div>${g.next?`<div class="g-next">👉 ${esc(g.next)}</div>`:''}<div class="bar"><div class="fill" style="width:${pct}%"></div></div><div class="g-meta">${st.done}/${st.total} 完成${goalMins(g)?` ・ 🕒 ${fmtHM(goalMins(g))}`:''}${st.next?` ・ 下個節點：${fmtDue(st.next.due)}「${esc(st.next.title)}」`:''}</div></div>`;
  }).join('')||emptyHTML('還沒有長期目標，新增一個吧');
  html+=`<button class="add-goal" id="add-goal">＋ 新增目標</button>`;
  document.getElementById('goal-list').innerHTML=html;
}
document.getElementById('goal-list').addEventListener('click',e=>{
  if(e.target.closest('#memo-toggle')){memoOpen=!memoOpen;renderGoals();if(memoOpen)document.getElementById('memo-text').focus();return;}
  if(e.target.closest('#add-goal')){openModal('newgoal');return;}
  const c=e.target.closest('.goal-card'); if(c){const g=goalById(c.dataset.gid); if(g)openModal('goal',g);}
});
document.getElementById('goal-list').addEventListener('input',e=>{ if(e.target.id==='memo-text'){memo.text=e.target.value;memo.upd=Date.now();saveMemoSoon();} });

/* ===================== 日曆 ===================== */
function renderCal(){
  const y=calMonth.getFullYear(),m=calMonth.getMonth();
  document.getElementById('cal-title').textContent=`${y} 年 ${m+1} 月`;
  const first=new Date(y,m,1); const gridStart=startOfDay(first)-first.getDay()*dayMs, gridEnd=gridStart+41*dayMs;
  // 完成的事也留著點點（沒日期的就畫在完成那天），未完成的排前面；考試標紅字；多天行程畫成一條線
  const byDay={}, exam=new Set(), band={};
  for(const t of alive()){
    const w=when(t)??(t.done?t.doneAt:null); if(w!=null)(byDay[w]=byDay[w]||[]).push(t);
    if(!t.done&&t.due!=null&&(t.tags||[]).includes('考試'))exam.add(t.due);
    if(t.dueEnd!=null&&t.due!=null&&t.dueEnd>t.due&&t.dueEnd>=gridStart&&t.due<=gridEnd){
      for(let d=Math.max(t.due,gridStart);d<=Math.min(t.dueEnd,gridEnd);d=startOfDay(d+dayMs+3600000))
        if(!band[d])band[d]={c:itemColor(t),s:d===t.due,e:d===t.dueEnd,title:t.title};
    }
  }
  for(const k in byDay)byDay[k].sort((a,b)=>a.done-b.done);
  let html=WD.split('').map(w=>`<div class="wd">${w}</div>`).join('');
  for(let i=0;i<42;i++){
    const ts=startOfDay(gridStart+i*dayMs+3600000),d=new Date(ts), b=band[ts];
    const cls=['cell',d.getMonth()!==m?'dim':'',ts===todayTs()?'today':'',ts===focusTs?'sel':'',b?'band':'',b&&b.s?'bs':'',b&&b.e?'be':''].join(' ');
    const dots=(byDay[ts]||[]).slice(0,4).map(t=>`<span class="dot" style="background:${itemColor(t)}"></span>`).join('');
    const mo=moodOf(ts);
    html+=`<button class="${cls}" data-ts="${ts}"${b?` style="--band:${b.c}" title="${esc(b.title)}"`:''}>${exam.has(ts)?'<span class="cexam">考</span>':''}${mo?`<span class="cmood">${mo}</span>`:''}<span class="num">${d.getDate()}</span><span class="dots">${dots}</span></button>`;
  }
  document.getElementById('cal-grid').innerHTML=html;
  document.getElementById('cal-hint').textContent=(isDesktop()?'點一天，左側立即顯示當天待辦':'點一天，開啟當天待辦')+(exam.size?' ・ 紅色「考」是考試':'');
}
function movePill(){ const on=document.querySelector('.tab.on'), p=document.getElementById('tab-pill'); if(!on||!p||!on.offsetWidth)return; p.style.width=on.offsetWidth+'px'; p.style.transform=`translateX(${on.offsetLeft}px)`; }
function render(){
  for(const p of document.querySelectorAll('.panel'))p.classList.remove('show');
  document.body.classList.toggle('wide',view==='week');
  document.body.classList.toggle('no-cap',view==='log'||view==='review');
  document.getElementById('right').classList.toggle('show-m',view==='cal');
  for(const b of document.querySelectorAll('.tab'))b.classList.toggle('on',b.dataset.v===view);
  document.querySelector('.tab[data-v="log"]').classList.toggle('live',timers.length>0);
  if(view==='today'){document.getElementById('panel-focus').classList.add('show');renderFocus();}
  if(view==='log'){document.getElementById('panel-log').classList.add('show');renderLog();}
  if(view==='week'){document.getElementById('panel-week').classList.add('show');renderWeek();}
  if(view==='review'){document.getElementById('panel-review').classList.add('show');renderReviewTab();}
  if(view==='all'){document.getElementById('panel-all').classList.add('show');renderAll();}
  if(view==='goals'){document.getElementById('panel-goals').classList.add('show');renderGoals();}
  if(view==='cal'||isDesktop())renderCal();
  lastAddedId=null; syncPadding(); movePill();
  document.querySelector('.tab[data-v="review"]').classList.toggle('dot',reviewNudge()!=null);
  document.getElementById('settings-btn').classList.toggle('alert',needBackup());
  if(revealNext&&!reduced()){ const p=document.querySelector('.panel.show'); if(p)[...p.querySelectorAll('.item,.mini,.goal-card,.day,.tray,.group>h2,.kpi,.rv-card')].slice(0,26).forEach((el,i)=>{ el.style.setProperty('--i',i); el.classList.add('reveal'); }); }
  revealNext=false;
}
document.addEventListener('click',e=>{ const f=e.target.closest('[data-fold]'); if(!f)return; const k=f.dataset.fold; openGroups.has(k)?openGroups.delete(k):openGroups.add(k); render(); });

/* ===================== 拖曳（電腦版：週計畫排程）===================== */
let dragId=null;
document.addEventListener('dragstart',e=>{ const it=e.target.closest&&e.target.closest('[data-id][draggable="true"]'); if(!it)return; dragId=it.dataset.id; e.dataTransfer.setData('text/plain',dragId); e.dataTransfer.effectAllowed='move'; it.classList.add('dragging'); });
document.addEventListener('dragend',()=>{ dragId=null; document.querySelectorAll('.dragging,.dz.over').forEach(x=>x.classList.remove('dragging','over')); });
document.addEventListener('dragover',e=>{ const z=e.target.closest&&e.target.closest('.dz'); if(!z||!dragId)return; e.preventDefault(); document.querySelectorAll('.dz.over').forEach(x=>{if(x!==z)x.classList.remove('over');}); z.classList.add('over'); });
document.addEventListener('drop',async e=>{
  const z=e.target.closest&&e.target.closest('.dz'); if(!z||!dragId)return; e.preventDefault();
  const t=tasks.find(x=>x.id===dragId); dragId=null; z.classList.remove('over'); if(!t)return;
  const ts=z.dataset.ts===''?null:+z.dataset.ts; t.plan=(ts!=null&&ts===t.due)?null:ts; if(ts==null&&t.due!=null)showToast('已取消排程，會回到截止日那天顯示');
  t.updated=Date.now(); buzz(8); render(); await persist(t);
});

/* ===================== 輸入區（收合 + 動態量測）===================== */
const $tagRow=document.getElementById('tag-row');
const $ctrlRow=document.getElementById('ctrl-row');
const $options=document.getElementById('options');
const $toggle=document.getElementById('opts-toggle');
const $capture=document.getElementById('capture');

function composerCount(){ return composer.tags.size+(composer.due!=null?1:0)+(composer.time!=null?1:0)+(composer.pri?1:0)+(composer.repeat?1:0)+(composer.dur?1:0)+(composer.goal?1:0); }
function renderQuick(){
  $tagRow.innerHTML=liveTagsSorted().map(t=>{const on=composer.tags.has(t.name);return `<button type="button" class="q" data-tag="${esc(t.name)}" style="${on?`background:${safeColor(t.color)};color:#fff`:''}">#${esc(t.name)}</button>`;}).join('')+`<button type="button" class="q" id="q-newtag">標籤 ⚙</button>`;
  const dueOn=composer.due!=null;
  const pickLabel=dueOn&&composer.due>todayTs()+dayMs?' '+fmtDue(composer.due):'';
  const cg=goalById(composer.goal);
  $ctrlRow.innerHTML=
      `<button type="button" class="q ${composer.due===todayTs()?'on':''}" data-due="0">今天</button>`
    + `<button type="button" class="q ${composer.due===todayTs()+dayMs?'on':''}" data-due="1">明天</button>`
    + `<button type="button" class="q ${dueOn&&composer.due>todayTs()+dayMs?'on':''}" id="q-pick">📅${pickLabel}</button>`
    + `<button type="button" class="q ${composer.time!=null?'on':''}" id="q-time">🕘${composer.time!=null?' '+fmtTime(composer.time):' 時間'}</button>`
    + `<button type="button" class="q ${composer.dur?'on':''}" id="q-dur">⏱${composer.dur?' '+fmtDur(composer.dur):' 時長'}</button>`
    + `<button type="button" class="q ${composer.goal?'on':''}" id="q-goal">${cg?esc(cg.emoji||'🎯')+' '+esc(shortTitle(cg)):'🎯 目標'}</button>`
    + `<button type="button" class="q ${composer.repeat?'on':''}" id="q-rep">🔁${composer.repeat?' '+REP_LABEL[composer.repeat]:' 重複'}</button>`
    + `<button type="button" class="q ${composer.pri?'on':''}" id="q-pri">！重要</button>`;
  const c=composerCount();
  $toggle.innerHTML = $options.classList.contains('open') ? '✕' : (c?`⚙<span class="badge">${c}</span>`:'⚙');
  $toggle.classList.toggle('on',$options.classList.contains('open'));
  syncPadding();
}
function openOptions(open){ $options.classList.toggle('open',open); renderQuick(); syncPadding(); }
$toggle.addEventListener('click',()=>openOptions(!$options.classList.contains('open')));
document.getElementById('input').addEventListener('focus',()=>{ if(!isDesktop())openOptions(true); });

const DURS=[null,30,60,120,180];
function quickClick(e){
  const b=e.target.closest('button'); if(!b)return;
  if(b.dataset.tag){ composer.tags.has(b.dataset.tag)?composer.tags.delete(b.dataset.tag):composer.tags.add(b.dataset.tag); }
  else if(b.dataset.due!==undefined){ const ts=todayTs()+(+b.dataset.due)*dayMs; composer.due=composer.due===ts?null:ts; }
  else if(b.id==='q-pick'){ const di=document.getElementById('date-input'); di.value=''; di.showPicker?di.showPicker():di.click(); }
  else if(b.id==='q-time'){ if(composer.time!=null)composer.time=null; else{ const ti=document.getElementById('time-input'); ti.value=''; ti.showPicker?ti.showPicker():ti.click(); } }
  else if(b.id==='q-dur'){ composer.dur=DURS[(DURS.indexOf(composer.dur)+1)%DURS.length]; }
  else if(b.id==='q-goal'){ openModal('pickgoal'); return; }
  else if(b.id==='q-rep'){ const seq=[null,'daily','weekly','monthly']; composer.repeat=seq[(seq.indexOf(composer.repeat)+1)%seq.length]; if(composer.repeat&&composer.due==null)composer.due=todayTs(); }
  else if(b.id==='q-pri') composer.pri=!composer.pri;
  else if(b.id==='q-newtag'){ openModal('tag'); return; }
  renderQuick();
}
$tagRow.addEventListener('click',quickClick);
$ctrlRow.addEventListener('click',quickClick);
document.getElementById('date-input').addEventListener('change',e=>{ if(e.target.value){const[y,m,d]=e.target.value.split('-').map(Number);composer.due=startOfDay(new Date(y,m-1,d));renderQuick();} });
document.getElementById('time-input').addEventListener('change',e=>{ if(e.target.value){const[h,mi]=e.target.value.split(':').map(Number);composer.time=h*60+mi;renderQuick();} });

/* 量測輸入區實際高度，動態設定底部留白，永不遮擋清單 */
function syncPadding(){
  if(isDesktop()){ document.body.style.paddingBottom=''; document.documentElement.style.setProperty('--toast-b','26px'); return; }
  const h=$capture.offsetHeight;
  document.body.style.paddingBottom=(h+16)+'px';
  document.documentElement.style.setProperty('--toast-b',(h+14)+'px');
}
new ResizeObserver(syncPadding).observe($capture);
let wasDesk=isDesktop();
addEventListener('resize',()=>{ syncPadding(); movePill(); if(isDesktop()!==wasDesk){ wasDesk=isDesktop(); render(); } });

/* 鍵盤升起時把輸入列頂上來，不被虛擬鍵盤蓋住（iOS / Android 皆適用） */
if(window.visualViewport){
  const vv=window.visualViewport;
  const followKeyboard=()=>{
    if(isDesktop()){ $capture.style.transform=''; document.body.classList.remove('kb'); return; }
    const gap=Math.max(0, window.innerHeight-(vv.height+vv.offsetTop));
    const up=gap>90;
    document.body.classList.toggle('kb',up);
    $capture.style.transform=up?`translateY(${-gap}px)`:'';
  };
  vv.addEventListener('resize',followKeyboard);
  vv.addEventListener('scroll',followKeyboard);
}

/* ===================== 提示條與復原 ===================== */
const $toast=document.getElementById('toast');
let toastTimer=null, undoFn=null;
function showToast(msg, fn, ms=5000, label='復原'){
  document.getElementById('toast-msg').textContent=msg;
  undoFn=fn||null;
  const tb=document.getElementById('toast-undo'); tb.style.display=fn?'':'none'; tb.textContent=label;
  $toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer=setTimeout(hideToast,ms);
}
function hideToast(){ $toast.classList.remove('show'); undoFn=null; }
document.getElementById('toast-undo').addEventListener('click',async()=>{ const f=undoFn; hideToast(); if(f)await f(); });

/* 刪除改為可復原，避免手機誤觸就沒了 */
async function softDelete(t){
  t.deleted=true; t.updated=Date.now(); buzz(10); render(); await persist(t);
  const name=t.title.length>14?t.title.slice(0,14)+'…':t.title;
  showToast('已刪除「'+name+'」', async()=>{ t.deleted=false; t.updated=Date.now(); render(); await persist(t); });
}

/* ===================== 新增 / 勾選 / 刪除 / 編輯 ===================== */
function blankTask(fields){
  const now=Date.now();
  return { id:now+Math.random().toString(36).slice(2,6), title:'', due:null, dueEnd:null, time:null, pri:false, repeat:null, tags:[],
    duration:null, plan:null, goalId:null, note:'', link:'', checks:[],
    done:false, doneAt:null, spawned:false, created:now, updated:now, deleted:false, ...fields };
}
function addTask(p, extra={}){
  const t=blankTask({ title:p.title, due:p.due??null, time:p.time??null, pri:!!p.pri, repeat:p.repeat||null,
    tags:[...new Set(p.tags||[])], duration:p.duration??null, goalId:p.goal??null, ...extra });
  if(t.repeat&&t.due==null)t.due=todayTs();
  tasks.unshift(t); lastAddedId=t.id;
  for(const n of t.tags) if(!tags.some(x=>x.name===n&&!x.del)) ensureTag(n);
  persist(t);
  return t;
}
document.getElementById('form').addEventListener('submit',e=>{
  e.preventDefault();
  const input=document.getElementById('input');
  const p=parse(input.value); if(!p.title)return;
  const merged={...p, due:composer.due??p.due, time:composer.time??p.time, pri:composer.pri||p.pri,
    repeat:composer.repeat||p.repeat, tags:[...composer.tags,...p.tags], duration:composer.dur??p.duration, goal:composer.goal??p.goal};
  if(merged.repeat&&merged.due==null)merged.due=focusTs||todayTs();
  if(merged.due==null&&view==='today'&&focusTs!==todayTs())merged.due=focusTs;
  addTask(merged); jelly(document.getElementById('submit-btn'));
  input.value=''; $hint.textContent='';
  composer.due=null;composer.time=null;composer.pri=false;composer.repeat=null;composer.tags.clear();composer.dur=null;composer.goal=null;
  if(!isDesktop())openOptions(false);
  renderQuick(); render();
});

const PRAISE=['太棒了！','又解決一件！','效率超高 ⚡','做得好！','離自由更近一步 🕊️','穩穩前進中 🌱','收工的感覺真好！','你比五分鐘前的自己更強了 💪','進度條因你而動 📈','手感正熱 🔥','漂亮收下 ✨','這就是實力 😎'];
const PRAISE_ALL=['清空啦！你是傳奇 🌟','完美的一天 ✨','全數殲滅！去耍廢吧 🛋️','今天的你無敵 🏆'];
const MILESTONES={3:'節奏出來了，繼續保持',7:'整整一週！太猛了',14:'兩週不間斷，穩定得可怕',30:'30 天，傳說級的自律',60:'兩個月了，已經是習慣',100:'100 天！你是神'};
const pick = arr => arr[Math.floor(Math.random()*arr.length)];

/* 連擊：90 秒內接連完成會累加 */
let combo=0, lastDoneAt=0;
async function toggleDone(t,clientX,clientY,el){
  t.done=!t.done; t.updated=Date.now();
  if(!t.done){ buzz(8); t.doneAt=null; render(); await persist(t); return; }
  buzz([18,40,24]);
  const firstToday=!alive().some(x=>x!==t&&x.done&&x.doneAt===todayTs());
  t.doneAt=todayTs();
  const st=streak();
  const allDone=when(t)===todayTs()&&alive().filter(x=>when(x)===todayTs()&&!x.done).length===0;
  // 重複任務：完成後自動生成下一次（排在今天或之後，檢查清單重設）
  const clone=spawnNext(t);  const now=Date.now(); combo=now-lastDoneAt<90000?combo+1:1; lastDoneAt=now;
  celebrate(clientX,clientY,{allDone,combo,nth:alive().filter(x=>x.done&&x.doneAt===todayTs()).length});
  if(el&&!reduced()) await animateOut(el);
  render();
  if(allDone) showBadge('✅','今日全部完成！',pick(PRAISE_ALL),'check');
  const tg=goalById(t.goalId); if(tg){ const s=goalStats(tg); if(s.total&&s.done===s.total)showBadge('🎯','目標達成！',shortTitle(tg)); }
  if(firstToday&&MILESTONES[st]) showBadge('🔥',`連續 ${st} 天`,MILESTONES[st]);
  // 完成的事會從清單消失，給一個復原的機會
  const name=t.title.length>14?t.title.slice(0,14)+'…':t.title;
  showToast('已完成「'+name+'」', async()=>{
    t.done=false; t.doneAt=null; t.updated=Date.now();
    if(clone){ clone.deleted=true; clone.updated=Date.now(); t.spawned=false; queuePush(taskRow(clone)); }
    render(); await persist(t);
  });
  await persist(t);
}

/* ===================== 時間紀錄 ===================== */
const liveLogs = () => logs.filter(l=>!l.deleted);
const fmtHM = m => m<60?`${m}m`:`${Math.floor(m/60)}h${m%60?String(m%60).padStart(2,'0')+'m':''}`;
const logColor = l => l.tag?tagColor(l.tag):'#94A3B8';
const nowMin = () => { const d=new Date(); return d.getHours()*60+d.getMinutes(); };
const logMins = day => unionMins(liveLogs().filter(l=>l.day===day));
/* 投入時間：從待辦開始的計時會記住是哪件事 */
const taskMins = id => liveLogs().filter(l=>l.taskId===id).reduce((s,l)=>s+(l.end-l.start),0);
function goalMins(g,from=-Infinity,to=Infinity){
  const ids=new Set(alive().filter(t=>t.goalId===g.id).map(t=>t.id));
  return liveLogs().filter(l=>l.taskId&&ids.has(l.taskId)&&l.day>=from&&l.day<=to).reduce((s,l)=>s+(l.end-l.start),0);
}
function goalDoneCheck(g,was){ const s=goalStats(g); if(s.total&&s.done===s.total&&was.done<was.total)showBadge('🎯','目標達成！',shortTitle(g)); }
const fmtAgo = ms => { const d=Math.floor((Date.now()-ms)/dayMs); return d<=0?'今天':d===1?'昨天':`${d} 天前`; };
function markSyncOk(){ lastSyncOk=Date.now(); Local.set('last-sync-ok',lastSyncOk); }
/* 「14:00-15:30 讀書 #課業」「9-10 早餐」「下午2-3 午睡」 */
function parseLog(raw){
  let text=' '+raw.trim()+' ', tag=null;
  text=text.replace(/#(\S+)/,(m,w)=>{tag=w;return' ';});
  const pm=/下午|晚上/.test(text);
  const m=text.match(/(\d{1,2})(?:[:：](\d{2}))?\s*[-–~～到至]\s*(\d{1,2})(?:[:：](\d{2}))?/);
  let start=null,end=null;
  if(m&&+m[1]<=24&&+m[3]<=24){
    let a=(+m[1])*60+(+(m[2]||0)), b=(+m[3])*60+(+(m[4]||0));
    if(pm&&a<720){a+=720;if(b<720)b+=720;}
    if(b<=a&&b+720>a&&b<720)b+=720;               // 11-1 → 11:00–13:00
    if(a<b&&b<=1440){ start=a; end=b; text=text.replace(m[0],' ').replace(/下午|晚上/,' '); }
  }
  return {start,end,tag,text:text.replace(/\s+/g,' ').trim()};
}
function addLog(fields){
  const now=Date.now();
  const l={id:'l'+now+Math.random().toString(36).slice(2,5),day:logDay,start:0,end:0,text:'',tag:null,created:now,updated:now,deleted:false,...fields};
  if(l.tag&&!tags.some(x=>x.name===l.tag&&!x.del))ensureTag(l.tag);
  logs.push(l); persistLog(l); return l;
}
async function persistLog(l){ await Local.set('logs',logs); queuePush(logRow(l)); }
function logDone(l){ buzz([12,30,12]); chime(0); showPraise(`記下了 ✍️ ${fmtHM(l.end-l.start)}`); }

/* 可以同時開好幾個計時（多工）；每個只存開始時間，所以滑走、鎖螢幕多久都算得準 */
function clockText(t){ const s=Math.max(0,Math.floor((Date.now()-t.startMs)/1000)); return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`; }
setInterval(()=>{ for(const c of document.querySelectorAll('.tclock[data-start]'))c.textContent=clockText({startMs:+c.dataset.start}); },1000);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&view==='log')renderLog(); });
async function saveTimers(){ await Local.set('timers',timers); }
async function startTimer(text,tag,taskId=null){
  const d=new Date();
  timers.push({id:'t'+d.getTime()+Math.random().toString(36).slice(2,5),text:text||'',tag:tag||null,taskId,startMs:d.getTime(),day:startOfDay(d)});
  await saveTimers(); buzz(12); render();
}
function timerToLog(t){
  const s=new Date(t.startMs), e=new Date();
  const start=s.getHours()*60+s.getMinutes(); let end=startOfDay(e)===t.day?e.getHours()*60+e.getMinutes():1440; if(end<=start)end=start+1;
  return addLog({day:t.day,start,end,text:t.text||'計時',tag:t.tag,taskId:t.taskId||null});
}
async function stopTimers(ids){
  const stopping=timers.filter(t=>ids.includes(t.id)); if(!stopping.length)return;
  const made=stopping.map(timerToLog);
  timers=timers.filter(t=>!ids.includes(t.id)); await saveTimers();
  logDone(made[0]); render();
  // 從待辦開始的計時：結束時順手問要不要標記完成
  const one=made.length===1?made[0]:null, task=one&&one.taskId?tasks.find(x=>x.id===one.taskId&&!x.deleted):null;
  if(task&&!task.done){ const nm=task.title.length>10?task.title.slice(0,10)+'…':task.title; showToast(`記了 ${fmtHM(one.end-one.start)}「${nm}」做完了嗎？`,()=>toggleDone(task),7000,'完成 ✓'); return; }
  const msg=made.length===1?`已記錄 ${fmtTime(made[0].start)}–${fmtTime(made[0].end)} ${made[0].text}`:`已記錄 ${made.length} 筆計時`;
  showToast(msg,async()=>{ for(const l of made){ l.deleted=true; l.updated=Date.now(); } render(); await Local.set('logs',logs); for(const l of made)queuePush(logRow(l)); });
}
/* 時段重疊時排成好幾條軌道；總時間用聯集算，同時做的不重複計 */
function laneMap(list){ const ends=[], m=new Map(); for(const l of list){ let i=ends.findIndex(e=>e<=l.start); if(i<0){i=ends.length;ends.push(0);} ends[i]=l.end; m.set(l,i); } return {m,n:Math.max(1,ends.length)}; }
function unionMins(list){ let tot=0,cs=0,ce=-1; for(const l of [...list].sort((a,b)=>a.start-b.start)){ if(l.start>ce){ if(ce>cs)tot+=ce-cs; cs=l.start; ce=l.end; } else ce=Math.max(ce,l.end); } if(ce>cs)tot+=ce-cs; return tot; }

function renderLog(){
  if(logDay==null)logDay=todayTs();
  const card=document.getElementById('log-card'), day=logDay, isToday=day===todayTs();
  const dd=new Date(day);
  document.getElementById('log-date').textContent=`${isToday?'今天 ・ ':''}${dd.getMonth()+1}月${dd.getDate()}日 週${WD[dd.getDay()]}`;
  document.getElementById('log-sub').textContent=isToday?'零碎時間都花在哪？記下來就看得見':'補記或查看這天的時間';
  document.getElementById('log-today').style.display=isToday?'none':'';
  const list=liveLogs().filter(l=>l.day===day).sort((a,b)=>a.start-b.start||a.end-b.end);
  const real=unionMins(list), sum=list.reduce((s,l)=>s+(l.end-l.start),0), multi=sum-real;
  const lastEnd=list.length?Math.max(...list.map(l=>l.end)):null, nm=nowMin();
  // 時間條：已記錄的 + 今天正在跑的計時（虛線）
  const live=isToday?timers.filter(t=>t.day===day).map(t=>{ const s=new Date(t.startMs); return {start:s.getHours()*60+s.getMinutes(),end:Math.max(nm,s.getHours()*60+s.getMinutes()+1),text:t.text,tag:t.tag,live:true}; }):[];
  const bars=[...list,...live].sort((a,b)=>a.start-b.start||a.end-b.end);
  const {m:lane,n:lanes}=laneMap(bars);
  let r0=360; const r1=1440; for(const b of bars)r0=Math.min(r0,Math.floor(b.start/60)*60);
  const pct=x=>(x-r0)/(r1-r0)*100;
  const ticks=[]; for(let h=r0/60;h<=24;h+=3)ticks.push(h);
  const byTag={}; for(const l of list){ const k=l.tag||''; byTag[k]=(byTag[k]||0)+(l.end-l.start); }
  const overlaps=l=>list.some(o=>o!==l&&o.start<l.end&&l.start<o.end);
  card.innerHTML=`<div class="log-head">🕒 時間紀錄<span>${real?`${isToday?'今天':'這天'}記了 ${fmtHM(real)}${multi?`（同時做 ${fmtHM(multi)}）`:''}`:'還沒有紀錄'}</span></div>
    ${timers.map(t=>`<div class="timer" data-tid="${esc(t.id)}"><span class="dotlive"></span><span class="tt">${esc(t.text||'計時中')}${t.tag?` <span class="ltag">#${esc(t.tag)}</span>`:''}</span><span class="tclock" data-start="${t.startMs}">${clockText(t)}</span><button type="button" class="log-btn go t-stop">■ 結束</button></div>`).join('')}
    ${timers.length>=2?`<div class="timer-all"><span>⇄ ${timers.length} 件事同時計時中</span><button type="button" class="log-btn t-stopall">全部結束</button></div>`:''}
    <form class="log-form" id="log-form" autocomplete="off"><input id="log-in" placeholder="${timers.length?'同時還在做什麼？':'14:00-15:30 讀書 #課業'}" enterkeyhint="done" autocomplete="off"><button type="submit" class="log-btn">＋ 記</button><button type="button" class="log-btn go" id="log-start">▶ 計時</button></form>
    <div class="log-hint">${lastEnd!=null&&isToday&&lastEnd<nm&&!timers.length?`<button type="button" class="log-fill" data-fill="${lastEnd}">↪ 接著記 ${fmtTime(lastEnd)}–${fmtTime(nm)}</button>`:'打「幾點-幾點 做什麼」按 ＋ 記；只打「做什麼」按 ▶ 計時。可以同時計好幾件事，時段重疊也沒關係。'}</div>
    ${bars.length?`<div class="tl" style="height:${8+lanes*18}px">${bars.map(b=>`<div class="tl-b${b.live?' live':''}" style="left:${pct(b.start).toFixed(2)}%;width:${(pct(b.end)-pct(b.start)).toFixed(2)}%;top:${4+lane.get(b)*18}px;background:${logColor(b)}" title="${fmtTime(b.start)}–${b.live?'現在':fmtTime(b.end)} ${esc(b.text)}"></div>`).join('')}${isToday&&nm>r0?`<div class="tl-now" style="left:${pct(nm).toFixed(2)}%"></div>`:''}</div>
    <div class="tl-ticks">${ticks.map((h,i)=>`<span style="left:${pct(h*60).toFixed(2)}%;transform:translateX(${i===0?'0':h===24?'-100%':'-50%'})">${h}</span>`).join('')}</div>`:''}
    ${list.length?`<div class="log-sum">${Object.entries(byTag).sort((a,b)=>b[1]-a[1]).map(([k,x])=>`<span class="tag ${k?'user':'dur'}"${k?` style="background:${tagColor(k)}"`:''}>${k?'#'+esc(k):'未分類'} ${fmtHM(x)}</span>`).join('')}</div>
    ${list.map(l=>`<div class="log-row" data-lid="${esc(l.id)}"><span class="lc" style="background:${logColor(l)}"></span><span class="lt">${fmtTime(l.start)}–${fmtTime(Math.min(l.end,1439))}</span><span class="lx">${esc(l.text||'（未命名）')}${l.tag?` <span class="ltag">#${esc(l.tag)}</span>`:''}${overlaps(l)?' <span class="lmulti">⇄ 同時</span>':''}</span><span class="ld">${fmtHM(l.end-l.start)}</span></div>`).join('')}`:''}`;
}
document.getElementById('log-prev').addEventListener('click',()=>{ logDay-=dayMs; revealNext=true; render(); });
document.getElementById('log-next').addEventListener('click',()=>{ logDay+=dayMs; revealNext=true; render(); });
document.getElementById('log-today').addEventListener('click',()=>{ logDay=todayTs(); revealNext=true; render(); });
const $logCard=document.getElementById('log-card');
$logCard.addEventListener('submit',e=>{
  e.preventDefault();
  const inp=document.getElementById('log-in'), p=parseLog(inp.value);
  if(p.start==null){ if(p.text)showToast('要有時間範圍，例如 14:00-15:30；或按 ▶ 開始計時'); return; }
  const l=addLog({day:logDay,start:p.start,end:p.end,text:p.text,tag:p.tag});
  logDone(l); renderLog();
});
$logCard.addEventListener('click',e=>{
  if(e.target.closest('#log-start')){ const p=parseLog(document.getElementById('log-in').value); startTimer(p.text,p.tag); return; }
  const st=e.target.closest('.t-stop'); if(st){ stopTimers([st.closest('.timer').dataset.tid]); return; }
  if(e.target.closest('.t-stopall')){ stopTimers(timers.map(t=>t.id)); return; }
  const f=e.target.closest('[data-fill]'); if(f){ const inp=document.getElementById('log-in'); inp.value=`${fmtTime(+f.dataset.fill)}-${fmtTime(nowMin())} `; inp.focus(); return; }
  const row=e.target.closest('.log-row'); if(row){ const l=logs.find(x=>x.id===row.dataset.lid); if(l)openModal('log',l); }
});

function bindActions(id){
  document.getElementById(id).addEventListener('click',async e=>{
    if(e.target.closest('a'))return;
    const sn=e.target.closest('[data-snooze]');
    if(sn){ const t=tasks.find(x=>x.id===sn.dataset.snooze); if(t){ if(t.due!=null&&(t.dueEnd??t.due)<todayTs()){t.due=todayTs();t.dueEnd=null;t.plan=null;} else t.plan=todayTs(); t.updated=Date.now();render();await persist(t);} return; }
    const item=e.target.closest('.item,.mini'); if(!item)return;
    const t=tasks.find(x=>x.id===item.dataset.id); if(!t)return;
    if(e.target.closest('.tick')) await toggleDone(t,e.clientX,e.clientY,item);
    else if(e.target.closest('.del')){ await softDelete(t); }
    else if(e.target.closest('.body')) openModal('edit',t);
  });
}
['focus-list','all-list','week-board'].forEach(bindActions);

const VIEWS=['today','log','week','review','all','goals','cal'];
document.getElementById('tabs').addEventListener('click',e=>{ const b=e.target.closest('.tab'); if(!b)return; if(view===b.dataset.v)return; view=b.dataset.v; prepView(); revealNext=true; render(); window.scrollTo({top:0}); });
document.getElementById('btn-back-today').addEventListener('click',()=>{focusTs=todayTs();revealNext=true;render();});
document.getElementById('filters').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){filter=b.dataset.f;renderAll();}});
document.getElementById('search').addEventListener('input',e=>{searchQ=e.target.value.trim();renderAll();});
document.getElementById('cal-grid').addEventListener('click',e=>{const c=e.target.closest('.cell');if(!c)return;if(view==='log'){logDay=+c.dataset.ts;revealNext=true;render();return;}focusTs=+c.dataset.ts;weekTs=mondayOf(focusTs);revealNext=true;const d=new Date(focusTs);if(d.getMonth()!==calMonth.getMonth())calMonth=new Date(d.getFullYear(),d.getMonth(),1);view='today';render();if(!isDesktop())window.scrollTo({top:0});});
document.getElementById('cal-prev').addEventListener('click',()=>{calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()-1,1);renderCal();});
document.getElementById('cal-next').addEventListener('click',()=>{calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+1,1);renderCal();});
document.getElementById('cal-today-btn').addEventListener('click',()=>{calMonth=new Date();calMonth.setDate(1);focusTs=todayTs();render();});
document.getElementById('btn-rand').addEventListener('click',()=>{
  let pool=alive().filter(t=>!t.done&&when(t)===focusTs);
  if(!pool.length&&focusTs===todayTs())pool=alive().filter(t=>!t.done&&(when(t)==null||isOverdue(t)));
  if(!pool.length){showPraise('這天沒有待辦，超讚 ✨');return;}
  const pick=pool[Math.floor(Math.random()*pool.length)];
  showPraise('就決定是你了：'+pick.title);
  const el=document.querySelector(`#focus-list .item[data-id="${pick.id}"]`);
  if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');}
});

/* ===================== 手勢：左右滑動切分頁 ===================== */
let swX=0,swY=0,swT=0,swEl=null;
addEventListener('touchstart',e=>{
  if(e.touches.length!==1){ swEl=null; return; }
  const t=e.touches[0]; swX=t.clientX; swY=t.clientY; swT=Date.now(); swEl=e.target;
},{passive:true});
addEventListener('touchend',e=>{
  if(!swEl||isDesktop())return;
  const el=swEl; swEl=null;
  if($overlay.classList.contains('show'))return;
  if(el.closest&&(el.closest('#capture')||el.closest('#toast')||el.closest('.tray-list')||el.closest('textarea')||el.closest('#log-card')||el.closest('#countdown')||el.closest('.heat-wrap')||el.closest('input')))return;
  const t=e.changedTouches[0], dx=t.clientX-swX, dy=t.clientY-swY;
  if(Date.now()-swT>600||Math.abs(dx)<62||Math.abs(dy)>46)return;
  if(el.closest&&el.closest('#cal-card')){
    calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+(dx<0?1:-1),1); renderCal(); buzz(8); return;
  }
  if(el.closest&&el.closest('#week-board')){ weekTs+=(dx<0?7:-7)*dayMs; revealNext=true; render(); buzz(8); return; }
  if(el.closest&&el.closest('#review-board')){ reviewTs+=(dx<0?7:-7)*dayMs; revealNext=true; render(); buzz(8); return; }
  const i=VIEWS.indexOf(view), n=i+(dx<0?1:-1);
  if(i<0||n<0||n>=VIEWS.length)return;
  view=VIEWS[n]; prepView(); revealNext=true; render(); scrollTo({top:0}); buzz(8);
},{passive:true});

/* ===================== 特效 ===================== */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function showPraise(msg,gold){ const p=document.getElementById('praise'); p.textContent=msg; p.classList.toggle('gold',!!gold); p.classList.remove('show'); void p.offsetWidth; p.classList.add('show'); }


/* 打勾：方框彈一下、勾勾畫出來、標題劃線，再整列收合 */
async function animateOut(el){
  el.classList.add('checking');
  await new Promise(r=>setTimeout(r,430));
  const h=el.offsetHeight; el.style.overflow='hidden';
  const a=el.animate([{height:h+'px',opacity:1,transform:'none'},{height:'0px',opacity:0,marginBottom:'0px',paddingTop:'0px',paddingBottom:'0px',transform:'translateX(36px) scale(.96)'}],{duration:320,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
  // 背景分頁可能暫停動畫，最多等 450ms 就繼續
  try{ await Promise.race([a.finished,new Promise(r=>setTimeout(r,450))]); }catch(e){}
}

/* 完成特效：衝擊波、閃光、第幾件、彩帶、音效、連擊 */
function celebrate(x,y,{allDone,combo,nth}){
  let msg=pick(PRAISE); if(combo>=2)msg=`連擊 ×${combo}！${msg}`;
  if(!allDone)showPraise(msg,combo>=3);
  chime(Math.min(combo-1,4));
  if(reduced())return;
  x=x||innerWidth/2; y=y||innerHeight/2;
  for(const c of ['','s2']){ const s=document.createElement('div'); s.className='shock '+c; s.style.left=x+'px'; s.style.top=y+'px'; document.body.appendChild(s); setTimeout(()=>s.remove(),900); }
  const f=document.getElementById('flash'); f.style.setProperty('--fx',x+'px'); f.style.setProperty('--fy',y+'px'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  const xe=document.createElement('div'); xe.className='xp-float'; xe.textContent=`今天第 ${nth} 件 ✓`; xe.style.left=x+'px'; xe.style.top=(y-26)+'px'; document.body.appendChild(xe); setTimeout(()=>xe.remove(),1200);
  confetti(x,y,allDone?'rain':combo>=3?'gold':'burst');
}

/* 徽章：連續天數、升級、今日全清，排隊一個一個播 */
const badgeQ=[]; let badgeBusy=false;
function showBadge(icon,title,sub,kind='hex'){ badgeQ.push({icon,title,sub,kind}); if(!badgeBusy)setTimeout(nextBadge,350); badgeBusy=true; }
function nextBadge(){
  const el=document.getElementById('badge'), b=badgeQ.shift();
  if(!b){ badgeBusy=false; return; }
  const shape=b.kind==='check'
    ? `<svg class="b-svg" viewBox="0 0 150 150"><circle class="hex ok" cx="75" cy="75" r="64"/><path class="ckp" d="M46 78 L67 99 L107 55"/></svg>`
    : `<svg class="b-svg" viewBox="0 0 150 150"><polygon class="hex" points="75,6 135,40 135,110 75,144 15,110 15,40"/></svg><div class="b-icon">${b.icon}</div>`;
  el.innerHTML=`<div class="b-wrap"><div class="b-rays"></div>${shape}</div><div class="b-title">${esc(b.title)}</div><div class="b-sub">${esc(b.sub||'')}</div>`;
  el.className='show'; chime(99); buzz([30,60,30,60,60]); confetti(innerWidth/2,innerHeight/2-30,'gold');
  setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>{ el.className=''; el.innerHTML=''; nextBadge(); },380); },2400);
}
document.getElementById('badge').addEventListener('click',()=>{ const el=document.getElementById('badge'); if(el.classList.contains('show'))el.classList.add('out'); });

/* 音效：用 Web Audio 合成，不需要音檔；連擊越高音越高 */
let soundOn=true, actx=null;
function chime(level=0){
  if(!soundOn)return;
  try{
    actx=actx||new (window.AudioContext||window.webkitAudioContext)();
    if(actx.state==='suspended')actx.resume();
    const t0=actx.currentTime, up=Math.pow(2,Math.max(0,level)*2/12);
    const notes=level>=99?[523.25,659.25,783.99,1046.5,1318.5]:[659.25*up,987.77*up,1318.5*up];
    notes.forEach((f,i)=>{ const o=actx.createOscillator(), g=actx.createGain(); o.type=i%2?'sine':'triangle'; o.frequency.value=f;
      const s=t0+i*(level>=99?0.09:0.06); g.gain.setValueAtTime(0,s); g.gain.linearRampToValueAtTime(level>=99?.16:.13,s+.012); g.gain.exponentialRampToValueAtTime(.0008,s+.6);
      o.connect(g).connect(actx.destination); o.start(s); o.stop(s+.65); });
  }catch(e){}
}

/* 長按確認：危險操作要按住填滿才執行 */
function holdToConfirm(btn,fn,ms=1100){
  btn.classList.add('hold'); let tmr=null;
  const stop=()=>{ clearTimeout(tmr); btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown',e=>{ e.preventDefault(); btn.classList.add('holding'); buzz(8); tmr=setTimeout(()=>{ btn.classList.remove('holding'); buzz(30); fn(); },ms); });
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>btn.addEventListener(ev,stop));
}
const jelly = el => { if(!el||reduced())return; el.classList.remove('jelly'); void el.offsetWidth; el.classList.add('jelly'); };

/* 彩帶引擎：多種形狀、可疊加多次噴發 */
const FX={cv:document.getElementById('fx-canvas'),ctx:null,raf:0,parts:[],
  init(){const dpr=Math.min(devicePixelRatio||1,1.5);this.cv.width=innerWidth*dpr;this.cv.height=innerHeight*dpr;this.ctx=this.cv.getContext('2d');this.ctx.setTransform(dpr,0,0,dpr,0,0);}};
const GOLDS=['#F59E0B','#FBBF24','#FDE68A','#D9A406','#FFF3C4','#FFFFFF'];
const BRIGHTS=[...TAG_COLORS,'#FBBF24','#F472B6','#34D399','#60A5FA','#F87171'];
function confetti(x,y,mode){
  if(reduced())return;
  const k=innerWidth<600?0.7:1, cx=x||innerWidth/2, cy=y||innerHeight/2;
  const COLORS=mode==='gold'?GOLDS:BRIGHTS;
  const shape=()=>{const r=Math.random(); return r<.42?'rect':r<.66?'circle':r<.84?'ribbon':'star';};
  const P=o=>({s:Math.random()*6+4,r:Math.random()*Math.PI*2,vr:(Math.random()-.5)*.4,c:COLORS[Math.floor(Math.random()*COLORS.length)],sh:shape(),life:1,decay:.009+Math.random()*.006,grav:.3,drag:.982,...o});
  const add=(n,f)=>{ for(let i=0;i<n*k;i++)FX.parts.push(f()); };
  const cannons=()=>{ for(const side of [0,1]) add(70,()=>{ const a=(55+Math.random()*25)*Math.PI/180, sp=Math.random()*9+15; return P({x:side?innerWidth+10:-10,y:innerHeight*.9,vx:(side?-1:1)*Math.cos(a)*sp,vy:-Math.sin(a)*sp,grav:.28}); }); };
  if(mode==='rain'){ add(160,()=>P({x:Math.random()*innerWidth,y:-20-Math.random()*240,vx:(Math.random()-.5)*4,vy:Math.random()*3+2,grav:.07,decay:.005})); cannons(); }
  else{ add(mode==='gold'?110:80,()=>{ const a=Math.random()*Math.PI*2, sp=Math.random()*11+4; return P({x:cx,y:cy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-4}); }); if(mode==='gold')cannons(); }
  runFX();
}
function drawStar(ctx,s){ ctx.beginPath(); for(let i=0;i<10;i++){ const rr=i%2?s*.45:s, a=i*Math.PI/5-Math.PI/2; ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr); } ctx.closePath(); ctx.fill(); }
function runFX(){
  if(FX.raf)return; FX.init(); FX.cv.style.display='block'; const ctx=FX.ctx;
  (function tick(){
    ctx.clearRect(0,0,innerWidth,innerHeight);
    FX.parts=FX.parts.filter(p=>p.life>0&&p.y<innerHeight+40);
    for(const p of FX.parts){
      p.vx*=p.drag; p.vy=p.vy*p.drag+p.grav; p.x+=p.vx; p.y+=p.vy; p.r+=p.vr; p.life-=p.decay;
      ctx.globalAlpha=Math.max(Math.min(p.life*1.6,1),0); ctx.fillStyle=p.c;
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.r);
      if(p.sh==='circle'){ ctx.beginPath(); ctx.arc(0,0,p.s*.45,0,Math.PI*2); ctx.fill(); }
      else if(p.sh==='ribbon'){ ctx.scale(1,Math.cos(p.r*3)); ctx.fillRect(-p.s*.18,-p.s,p.s*.36,p.s*2); }
      else if(p.sh==='star'){ drawStar(ctx,p.s*.75); }
      else { ctx.scale(1,Math.cos(p.r*2)); ctx.fillRect(-p.s/2,-p.s*.3,p.s,p.s*.6); }
      ctx.restore();
    }
    ctx.globalAlpha=1;
    if(FX.parts.length&&!document.hidden) FX.raf=requestAnimationFrame(tick);
    else { FX.parts=[]; FX.raf=0; ctx.clearRect(0,0,innerWidth,innerHeight); FX.cv.style.display='none'; }
  })();
}

/* ===================== 儲存 + 同步 ===================== */
/* 目標、心情、筆記也存在同一張表；data 裡放 deleted:true，舊版 App 讀到會當成已刪除而忽略 */
const taskRow  = t => ({id:t.id,data:t,updated:t.updated,deleted:!!t.deleted});
const goalRow  = g => ({id:'g:'+g.id,data:{kind:'goal',deleted:true,goal:g},updated:g.updated,deleted:!!g.deleted});
const tagsRow  = () => ({id:'__tags__',data:{tags},updated:Date.now(),deleted:false});
const moodsRow = () => ({id:'__moods__',data:{kind:'moods',deleted:true,moods},updated:Date.now(),deleted:false});
const logRow   = l => ({id:'l:'+l.id,data:{kind:'log',deleted:true,log:l},updated:l.updated,deleted:!!l.deleted});
const memoRow  = () => ({id:'__memo__',data:{kind:'memo',deleted:true,memo},updated:memo.upd||Date.now(),deleted:false});
async function persist(t){ await Local.set('tasks',tasks); queuePush(taskRow(t)); }
function queuePush(row){ pendingPush=pendingPush.filter(r=>r.id!==row.id); pendingPush.push(row); flushPush(); }
function queueMany(rows){ const ids=new Set(rows.map(r=>r.id)); pendingPush=pendingPush.filter(r=>!ids.has(r.id)).concat(rows); flushPush(); }
let flushing=false;
async function flushPush(){
  if(!Cloud.enabled||flushing||!pendingPush.length)return;
  flushing=true; const batch=pendingPush.splice(0); let ok=false;
  try{await Cloud.push(batch);setSyncDot('ok');ok=true;markSyncOk();}catch(e){pendingPush.unshift(...batch.filter(b=>!pendingPush.some(p=>p.id===b.id)));setSyncDot('err');}
  flushing=false; if(ok&&pendingPush.length)flushPush();
}
addEventListener('online',flushPush);
function mergeTags(ct){ for(const t of ct){ const l=tags.find(x=>x.name===t.name); if(!l)tags.push(t); else if((t.upd||0)>(l.upd||0))Object.assign(l,t); } }
function mergeMoods(cm){ for(const k in cm){ const r=cm[k], l=moods[k]; if(r&&(!l||(r.upd||0)>(l.upd||0)))moods[k]=r; } }
async function saveAll(){ await Local.set('tasks',tasks); await Local.set('tags',tags); await Local.set('goals',goals); await Local.set('moods',moods); await Local.set('memo',memo); await Local.set('logs',logs); }
async function fullSync(){
  if(!Cloud.enabled){setSyncDot('');return;}
  try{
    const rows=await Cloud.pull(); const localMap=new Map(tasks.map(t=>[t.id,t])); const goalMap=new Map(goals.map(g=>[g.id,g])); const logMap=new Map(logs.map(l=>[l.id,l])); const toPush=[];
    for(const row of rows){
      const id=String(row.id), data=row.data||{};
      if(id==='__tags__'){mergeTags(data.tags||[]);continue;}
      if(id==='__moods__'){mergeMoods(data.moods||{});continue;}
      if(id==='__memo__'){ if(data.memo&&(data.memo.upd||0)>(memo.upd||0))memo=data.memo; continue; }
      if(id.startsWith('l:')){
        const rl=data.log; if(!rl)continue; const ll=logMap.get(rl.id);
        if(!ll)logs.push(rl); else if((rl.updated||0)>(ll.updated||0))Object.assign(ll,rl); else if((ll.updated||0)>(rl.updated||0))toPush.push(logRow(ll));
        logMap.delete(rl.id); continue;
      }
      if(id.startsWith('g:')){
        const rg=data.goal; if(!rg)continue; const lg=goalMap.get(rg.id);
        if(!lg)goals.push(rg); else if((rg.updated||0)>(lg.updated||0))Object.assign(lg,rg); else if((lg.updated||0)>(rg.updated||0))toPush.push(goalRow(lg));
        goalMap.delete(rg.id); continue;
      }
      if(typeof data.title!=='string')continue;
      const local=localMap.get(id);
      if(!local)tasks.push(data);
      else if((row.updated||0)>(local.updated||0))Object.assign(local,data);
      else if((local.updated||0)>(row.updated||0))toPush.push(taskRow(local));
      localMap.delete(id);
    }
    for(const[,local]of localMap)toPush.push(taskRow(local));
    for(const[,g]of goalMap)toPush.push(goalRow(g));
    for(const[,l]of logMap)toPush.push(logRow(l));
    toPush.push(tagsRow(),moodsRow()); if(memo.upd)toPush.push(memoRow());
    await Cloud.push(toPush); migrate();
    await saveAll();
    setSyncDot('ok'); markSyncOk();
  }catch(e){console.error(e);setSyncDot('err');}
  render(); renderQuick();
}
function scrubState(){
  const safeId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,160}$/.test(v);
  const list=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'&&safeId(x.id)):[];
  tasks=list(tasks);goals=list(goals);logs=list(logs);timers=list(timers);
  tags=Array.isArray(tags)?tags.filter(t=>t&&typeof t.name==='string').map(t=>({...t,color:safeColor(t.color)})):[];
  for(const t of tasks)t.checks=list(t.checks);
  for(const g of goals)g.steps=list(g.steps);
}
function migrate(){
  scrubState();
  const LEGACY={todo:['待辦','#4F46E5'],hw:['作業','#D97706'],work:['工作','#0D9488'],event:['日程','#DB2777']};
  let changed=false;
  const fill=(t,k,v)=>{ if(t[k]===undefined){t[k]=v;changed=true;} };
  for(const t of tasks){
    if(t.cat&&LEGACY[t.cat]){const[name,color]=LEGACY[t.cat];if(!tags.some(x=>x.name===name))tags.push({name,color,del:false,upd:1});t.tags=[...new Set([...(t.tags||[]),name])];delete t.cat;t.updated=Date.now();changed=true;}
    if(typeof t.title!=='string'){t.title=String(t.title??'');changed=true;}
    fill(t,'time',null);
    if(t.done&&t.doneAt===undefined){t.doneAt=startOfDay(t.updated||Date.now());changed=true;}
    if(t.doneAt===undefined)t.doneAt=null;
    if(t.pts!==undefined){delete t.pts;changed=true;}
    fill(t,'repeat',null);
    if(t.spawned===undefined)t.spawned=false;
    fill(t,'plan',null); fill(t,'dueEnd',null); fill(t,'duration',null); fill(t,'goalId',null);
    fill(t,'note',''); fill(t,'link',''); fill(t,'checks',[]);
  }
  for(const g of tags)if(g.del===undefined){g.del=false;g.upd=g.upd||1;changed=true;}
  for(const g of goals){ if(!Array.isArray(g.steps)){g.steps=[];changed=true;} if(g.deleted===undefined){g.deleted=false;changed=true;} }
  return changed;
}

/* ===================== 匯入 ／ 匯出 ===================== */
function exportData(){
  const d={format:'quickdo-backup',version:3,exported:new Date().toISOString(),tasks,tags,goals,moods,memo,logs};
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:'application/json'}));
  const n=new Date(); a.download=`quickdo-backup-${n.getFullYear()}${String(n.getMonth()+1).padStart(2,'0')}${String(n.getDate()).padStart(2,'0')}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  lastBackup=Date.now(); Local.set('lastBackup',lastBackup); render();
}
/* "2026-10-20" → 當地午夜；"2026-10-20 11:00:00Z" → 換成當地時間 */
function parseWhen(s){
  if(!s)return null;
  if(/^\d{4}-\d{2}-\d{2}$/.test(s)){ const[y,m,d]=s.split('-').map(Number); return {ts:startOfDay(new Date(y,m-1,d)),time:null,ms:null}; }
  const d=new Date(String(s).replace(' ','T')); if(isNaN(d))return null;
  return {ts:startOfDay(d),time:d.getHours()*60+d.getMinutes(),ms:d.getTime()};
}
function addTagIfMissing(name,color,now){ const ex=tags.find(x=>x.name===name); if(!ex)tags.push({name,color:color||tagColor(name),del:false,upd:now}); else if(ex.del){ex.del=false;ex.upd=now;} }
const mkChecks = (id,list) => (list||[]).map((c,i)=>typeof c==='string'?{id:id+'-c'+i,t:c,done:false}:{id:id+'-c'+i,t:c.t,done:!!c.done});

/* Notion 等外部來源轉出的通用格式；用固定 id，重複匯入會跳過已存在的 */
function importPortable(d){
  const now=Date.now(), rows=[]; let nT=0,nG=0,skip=0;
  for(const tg of d.tags||[]) addTagIfMissing(tg.name,tg.color,now);
  const gmap={};
  for(const x of d.goals||[]){
    const id='n-'+(x.notion||x.key); gmap[x.key]=id;
    if(goals.some(g=>g.id===id)){skip++;continue;}
    const g={id,emoji:x.emoji||'🎯',title:x.title,next:x.next||'',steps:(x.steps||[]).map((s,i)=>({id:id+'-s'+i,t:s.t,done:!!s.done})),note:x.note||'',link:x.link||(x.notion?'https://www.notion.so/'+x.notion:''),created:now,updated:now,deleted:false};
    goals.push(g); rows.push(goalRow(g)); nG++;
  }
  for(const x of d.tasks||[]){
    const id=x.id||('n-'+x.notion);
    if(tasks.some(t=>t.id===id)){skip++;continue;}
    const a=parseWhen(x.start), b=parseWhen(x.end);
    let dueEnd=null, duration=x.duration??null;
    if(a&&b){ if(a.ms!=null&&b.ms!=null)duration=Math.round((b.ms-a.ms)/60000); else if(b.ts>a.ts)dueEnd=b.ts; }
    const tl=[...(x.tags||[])]; if(x.exam&&!tl.includes('考試'))tl.push('考試');
    for(const n of tl)addTagIfMissing(n,null,now);
    const t=blankTask({id,title:x.title,due:a?a.ts:null,dueEnd,time:a?a.time:null,pri:!!(x.pri||x.exam),repeat:x.repeat||null,tags:tl,duration,
      goalId:x.goal?(gmap[x.goal]||null):null,note:x.note||'',link:x.link||(x.notion?'https://www.notion.so/'+x.notion:''),checks:mkChecks(id,x.checks),
      done:!!x.done,doneAt:x.done?Math.min(a?a.ts:todayTs(),todayTs()):null,created:now,updated:now});
    tasks.push(t); rows.push(taskRow(t)); nT++;
  }
  if(d.memo&&!memo.text.includes(d.memo.slice(0,30))){ memo={text:memo.text?memo.text+'\n\n'+d.memo:d.memo,upd:now}; rows.push(memoRow()); }
  rows.push(tagsRow());
  return {rows,msg:`匯入 ${nT} 筆待辦、${nG} 個目標${skip?`（${skip} 筆已存在，略過）`:''}`};
}
function importBackup(d){
  const rows=[]; let n=0;
  for(const t of d.tasks||[]){ if(!t||typeof t.title!=='string')continue; const l=tasks.find(x=>x.id===t.id); if(!l){tasks.push(t);rows.push(taskRow(t));n++;} else if((t.updated||0)>(l.updated||0)){Object.assign(l,t);rows.push(taskRow(l));n++;} }
  for(const g of d.goals||[]){ const l=goals.find(x=>x.id===g.id); if(!l){goals.push(g);rows.push(goalRow(g));} else if((g.updated||0)>(l.updated||0)){Object.assign(l,g);rows.push(goalRow(l));} }
  for(const l of d.logs||[]){ const x=logs.find(y=>y.id===l.id); if(!x){logs.push(l);rows.push(logRow(l));} else if((l.updated||0)>(x.updated||0)){Object.assign(x,l);rows.push(logRow(x));} }
  mergeTags(d.tags||[]); mergeMoods(d.moods||{});
  if(d.memo&&(d.memo.upd||0)>(memo.upd||0))memo=d.memo;
  rows.push(tagsRow(),moodsRow(),memoRow());
  return {rows,msg:`從備份還原／合併 ${n} 筆待辦`};
}
/* 舊版「矩陣週計畫」(time.0) 的 localStorage 資料 */
function importTime0(d){
  const now=Date.now(), rows=[]; let nT=0,nG=0;
  const clean=s=>String(s||'').replace(/�/g,'').replace(/^[👤👥?]+\s*/u,'').trim();
  const byOrig={}, fresh=new Set(), used=new Set();
  for(const z of ['inbox','q1','q2']) for(const x of (d.matrix&&d.matrix[z])||[]){
    const id='t0-'+x.id; byOrig[x.id]=id; if(tasks.some(t=>t.id===id))continue;
    const a=parseWhen(x.dueDate);
    if(x.type==='group')addTagIfMissing('合作','#0D9488',now);
    const t=blankTask({id,title:clean(x.text),due:a?a.ts:null,duration:+x.duration||null,tags:x.type==='group'?['合作']:[],pri:z!=='inbox',done:!!x.completed,doneAt:x.completed?todayTs():null});
    tasks.push(t); fresh.add(id); rows.push(taskRow(t)); nT++;
  }
  for(const [date,list] of Object.entries(d.planner||{})) for(const x of list||[]){
    const a=parseWhen(date); if(!a)continue;
    const mid=x.originalId&&byOrig[x.originalId];
    if(mid&&!fresh.has(mid)&&tasks.some(t=>t.id===mid))continue;        // 之前匯入過
    if(mid&&fresh.has(mid)&&!used.has(mid)){ const m=tasks.find(t=>t.id===mid); m.plan=a.ts===m.due?null:a.ts; if(x.completed){m.done=true;m.doneAt=a.ts;} used.add(mid); continue; }
    const id='t0-'+x.id; if(tasks.some(t=>t.id===id))continue;
    const b=parseWhen(x.dueDate);
    const t=blankTask({id,title:clean(x.text),due:b?b.ts:null,plan:a.ts,duration:+x.duration||null,tags:x.type==='group'?['合作']:[],done:!!x.completed,doneAt:x.completed?a.ts:null});
    if(t.plan===t.due)t.plan=null; if(t.due==null){t.due=t.plan;t.plan=null;}
    tasks.push(t); rows.push(taskRow(t)); nT++;
  }
  for(const g0 of d.goals||[]){
    const id='t0-'+g0.id; if(goals.some(g=>g.id===id))continue;
    const g={id,emoji:'🏔️',title:clean(g0.title)||'目標',next:'',steps:(g0.subTasks||[]).map((s,i)=>({id:id+'-s'+i,t:clean(s.text),done:!!s.done})),note:'',link:'',created:now,updated:now,deleted:false};
    goals.push(g); rows.push(goalRow(g)); nG++;
  }
  let nM=0; for(const [date,v] of Object.entries(d.moods||{})){ const a=parseWhen(date); if(a&&v&&!(moods[a.ts]&&moods[a.ts].v)){moods[a.ts]={v:+v,upd:now};nM++;} }
  rows.push(tagsRow(),moodsRow());
  return {rows,msg:`從舊版匯入 ${nT} 筆待辦、${nG} 個目標、${nM} 天心情`};
}
async function runImport(d){
  let res;
  if(d&&d.format==='quickdo-import') res=importPortable(d);
  else if(d&&d.format==='quickdo-backup') res=importBackup(d);
  else if(d&&(d.matrix||d.planner)) res=importTime0(d);
  else throw new Error('看不懂這個檔案的格式');
  migrate(); await saveAll(); queueMany(res.rows);
  render(); renderQuick();
  return res.msg;
}
document.getElementById('file-in').addEventListener('change',async e=>{
  const f=e.target.files[0]; e.target.value=''; if(!f)return;
  const msg=document.getElementById('data-msg');
  try{ const text=await f.text(); const m=await runImport(JSON.parse(text)); if(msg){msg.textContent='✓ '+m;msg.className='ok';} showToast('✓ '+m); }
  catch(err){ console.error(err); if(msg){msg.textContent='匯入失敗：'+err.message;msg.className='err';} }
});

/* ===================== 深色模式 ===================== */
/* 預設跟隨系統；按月亮／太陽或在 ⚙ 選擇後會記住 */
let themePref='system';
const sysDark=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){
  const mode=themePref==='system'?(sysDark.matches?'dark':'light'):themePref;
  document.documentElement.setAttribute('data-theme',mode);
  document.getElementById('theme-btn').textContent=mode==='dark'?'☀️':'🌙';
  document.querySelector('meta[name=theme-color]').setAttribute('content',mode==='dark'?'#15171C':'#F7F6F1');
}
if(sysDark.addEventListener)sysDark.addEventListener('change',()=>{ if(themePref==='system')applyTheme(); });
document.getElementById('theme-btn').addEventListener('click',async()=>{
  themePref=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
  applyTheme(); await Local.set('theme',themePref);
});
/* ===================== 彈窗 ===================== */
const $overlay=document.getElementById('overlay');
const $modal=document.getElementById('modal');
function closeModal(){$overlay.classList.remove('show');$modal.innerHTML='';$modal.style.transform='';document.body.classList.remove('locked');}
$overlay.addEventListener('click',e=>{if(e.target===$overlay)closeModal();});
new MutationObserver(()=>document.body.classList.toggle('locked',$overlay.classList.contains('show')))
  .observe($overlay,{attributes:true,attributeFilter:['class']});

/* 由上緣往下滑可關閉彈窗 */
let shY=null;
$modal.addEventListener('touchstart',e=>{ shY=($modal.scrollTop<=0&&e.touches.length===1&&!e.target.closest('textarea'))?e.touches[0].clientY:null; },{passive:true});
$modal.addEventListener('touchmove',e=>{
  if(shY==null)return;
  const d=e.touches[0].clientY-shY;
  $modal.style.transition='none';
  $modal.style.transform=d>0?`translateY(${d}px)`:'';
},{passive:true});
$modal.addEventListener('touchend',e=>{
  if(shY==null)return;
  const d=e.changedTouches[0].clientY-shY; shY=null;
  $modal.style.transition='';
  if(d>110){closeModal();} else {$modal.style.transform='';}
},{passive:true});

/* 檢查清單（待辦與目標共用） */
function checksHTML(list){
  return list.map(c=>`<div class="ck-row ${c.done?'done':''}" data-cid="${esc(c.id)}"><button type="button" class="ck" aria-label="切換"></button><span class="ck-t">${esc(c.t)}</span><button type="button" class="ck-x" aria-label="刪除">×</button></div>`).join('');
}
function bindChecks(box,list,onChange){
  box.onclick=e=>{ const row=e.target.closest('.ck-row'); if(!row)return; const i=list.findIndex(c=>c.id===row.dataset.cid); if(i<0)return;
    if(e.target.closest('.ck-x'))list.splice(i,1); else if(e.target.closest('.ck')){ list[i].done=!list[i].done; buzz(list[i].done?14:8); } else return;
    onChange(); };
}

function openModal(kind,task){
  if(kind==='help'){
    $modal.innerHTML=`<h2>📖 QuickDo 使用說明</h2><div class="help-sec">
      <h3>⚡ 快速記錄</h3><p>輸入一句話按 Enter 就記下，會自動聽懂日期、時間、時長、標籤、目標、重要度和重複：</p>
      <p><code>每週三晚上九點開會 #社團</code><br><code>週五 交初稿 2h @論文 !</code><br><code>半小時後拿包裹</code> ・ <code>每天 吃維他命</code></p>
      <p><code>2h</code>／<code>30m</code>／<code>45分鐘</code> 是預估時間；<code>@名稱</code> 會歸到名稱相符的長期目標。不想打字就點 <b>⚙</b> 直接點選。</p>
      <h3>🗓 本週（週計畫）</h3><p>一週七天一次看完，每天顯示件數和預估時數，超過 6 小時會變紅。電腦版可以把卡片拖到某一天，代表「那天要做」，截止日不會變；手機版點卡片設定「哪天做」。</p>
      <h3>🏔️ 目標</h3><p>每個目標有「下一個動作」、里程碑步驟、相關待辦和筆記，進度自動計算。按「放進待辦」就把下一個動作變成一筆待辦。</p>
      <h3>☑ 檢查清單、備註、連結</h3><p>點任一筆待辦可以加檢查清單（像要帶的資料、要繳的表單…）、備註和連結。</p>
      <h3>😊 心情 ・ 🔥 連續天數</h3><p>「今天」頁可以記每天心情，日曆和週計畫上都看得到；想多寫一句話，到「回顧」分頁。每天完成一件事，連續天數 +1。</p>
      <h3>🕒 計時</h3><p>編輯待辦時按「▶ 用這件事開始計時」，結束時能順手標記完成，投入的時間會累計在待辦和目標上。「計時」分頁可以記零碎時間：打 <code>14:00-15:30 讀書 #課業</code> 按 ＋ 記，或只打「讀書」按 ▶ 開始計時、做完按 ■ 結束。多工時可以同時開好幾個計時，重疊的時段會排成上下好幾條，總時間不會重複算。會畫成一天的時間條，並依標籤加總。</p>
      <h3>📊 回顧</h3><p>獨立的「回顧」分頁：今天的一句話、⏳ 倒數（標記重要、加了 #考試、或有多天期間的事）、🧹 一次整理逾期，以及每週完成幾件、時間花在哪、心情、12 週熱力圖、目標進展和下週截止。週日傍晚和週一早上，分頁上會出現小圓點提醒你看。</p>
      <h3>⌨️ 電腦版快捷鍵</h3><p><code>N</code> 新增 ・ <code>/</code> 搜尋 ・ <code>1</code>–<code>6</code> 切換分頁 ・ <code>T</code> 回到今天 ・ <code>?</code> 說明 ・ <code>Esc</code> 關閉</p>
      <h3>🎉 特效與徽章</h3><p>每完成一件事都有特效；90 秒內接連完成會觸發連擊。連續天數達標、今天全部做完會跳出徽章。音效可以在 ⚙ 關掉。</p>
      <h3>💾 備份與同步</h3><p>右上 ⚙ 可以匯出備份。這個空白版不匯入原工具資料，新工作區使用目前登入的 Google 帳號同步。</p>
    </div><div class="modal-btns"><button class="primary" id="m-cancel">知道了</button></div>`;
    $overlay.classList.add('show');
  }
  else if(kind==='tag'){
    let picked=TAG_COLORS[liveTags().length%TAG_COLORS.length];
    const manageHTML=()=>liveTags().map(t=>`<button type="button" class="tg" data-name="${esc(t.name)}" style="background:${safeColor(t.color)}">#${esc(t.name)} <span class="x">×</span></button>`).join('')||'<span style="font-size:13px;color:var(--ink-soft)">還沒有標籤</span>';
    $modal.innerHTML=`<h2>標籤管理</h2><h3>新增標籤</h3><input type="text" id="tag-name" maxlength="12" placeholder="名稱，例如：微積分、社團、打工"><label>顏色</label><div class="swatches">${TAG_COLORS.map(c=>`<button type="button" class="swatch ${c===picked?'on':''}" data-c="${c}" style="background:${c}" aria-label="顏色"></button>`).join('')}</div><h3>現有標籤(點 × 兩次刪除，會同時從所有事項移除)</h3><div class="tag-manage" id="tag-manage">${manageHTML()}</div><div class="modal-btns"><button id="m-cancel">關閉</button><button class="primary" id="m-ok">新增</button></div>`;
    $overlay.classList.add('show');
    const inp=document.getElementById('tag-name'); setTimeout(()=>inp.focus(),60);
    $modal.querySelector('.swatches').onclick=e=>{const b=e.target.closest('.swatch');if(!b)return;picked=b.dataset.c;$modal.querySelectorAll('.swatch').forEach(s=>s.classList.toggle('on',s===b));};
    document.getElementById('tag-manage').onclick=async e=>{const b=e.target.closest('.tg');if(!b)return;if(!b.classList.contains('confirm')){$modal.querySelectorAll('.tg').forEach(x=>x.classList.remove('confirm'));b.classList.add('confirm');b.querySelector('.x').textContent='確定刪除？';return;}await deleteTag(b.dataset.name);document.getElementById('tag-manage').innerHTML=manageHTML();renderQuick();render();};
    document.getElementById('m-ok').onclick=async()=>{const name=inp.value.trim().replace(/^#/,'');if(name){await ensureTag(name,picked);composer.tags.add(name);inp.value='';document.getElementById('tag-manage').innerHTML=manageHTML();renderQuick();render();inp.focus();}};
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();document.getElementById('m-ok').click();}};
  }
  else if(kind==='edit'){
    const t=task; const sel=new Set(t.tags||[]); let rep=t.repeat||null, dur=t.duration||null;
    const checks=(t.checks||[]).map(c=>({...c}));
    const link=safeUrl(t.link);
    const segHTML=(id,opts,cur)=>`<div class="seg" id="${id}">${opts.map(([v,l])=>`<button type="button" data-v="${v}" class="${String(cur??'')===String(v)?'on':''}">${l}</button>`).join('')}</div>`;
    $modal.innerHTML=`<h2>編輯</h2>
      <label for="e-title">內容</label><input type="text" id="e-title" value="${esc(t.title)}">
      <div class="row" style="margin-top:8px"><button type="button" class="mini-btn" id="e-timer">${timers.some(x=>x.taskId===t.id)?'⏺ 計時中，去看看':'▶ 用這件事開始計時'}</button>${taskMins(t.id)?`<span style="font-size:12.5px;color:var(--ink-soft)">🕒 已投入 ${fmtHM(taskMins(t.id))}</span>`:''}</div>
      <label for="e-goal">歸屬目標</label><select id="e-goal"><option value="">（無）</option>${liveGoals().map(g=>`<option value="${esc(g.id)}" ${g.id===t.goalId?'selected':''}>${esc(g.emoji||'🎯')} ${esc(shortTitle(g))}</option>`).join('')}</select>
      <label>標籤</label><div class="tag-pick">${liveTagsSorted().map(g=>`<button type="button" class="q" data-tag="${esc(g.name)}" style="${sel.has(g.name)?`background:${safeColor(g.color)};color:#fff;box-shadow:none`:'box-shadow:none;border:1.5px solid var(--line)'}">#${esc(g.name)}</button>`).join('')||'<span style="font-size:13px;color:var(--ink-soft)">還沒有標籤</span>'}</div>
      <div class="two"><div><label for="e-date">截止日</label><input type="date" id="e-date" value="${toInput(t.due)}"></div><div><label for="e-time">時間</label><input type="time" id="e-time" value="${t.time!=null?fmtTime(t.time):''}"></div></div>
      ${t.dueEnd!=null?`<label for="e-dend">結束日（期間）</label><input type="date" id="e-dend" value="${toInput(t.dueEnd)}">`:''}
      <label for="e-plan">哪天做（計畫日，不填就跟截止日同一天）</label>
      <div class="row"><input type="date" id="e-plan" value="${toInput(t.plan)}"><button type="button" class="mini-btn" data-plan="0">今天</button><button type="button" class="mini-btn" data-plan="1">明天</button><button type="button" class="mini-btn" data-plan="x">清除</button></div>
      <label>預估時間</label>${segHTML('e-dur',[['','不設'],[15,'15m'],[30,'30m'],[60,'1h'],[90,'1.5h'],[120,'2h'],[180,'3h']],dur)}
      <label>重複</label>${segHTML('e-rep',[['','不重複'],['daily','每天'],['weekly','每週'],['monthly','每月']],rep)}
      <h3>☑ 檢查清單</h3><div id="e-checks"></div>
      <div class="row"><input type="text" id="e-ck-in" placeholder="新增項目…"><button type="button" class="mini-btn" id="e-ck-add">＋</button></div>
      <label for="e-note">備註</label><textarea id="e-note" rows="3" placeholder="細節、要帶的東西、誰負責…">${esc(t.note||'')}</textarea>
      <label for="e-link">連結</label><div class="row"><input type="text" id="e-link" value="${esc(t.link||'')}" placeholder="https://">${link?`<a class="mini-btn" href="${esc(link)}" target="_blank" rel="noopener">開啟</a>`:''}</div>
      <label style="display:flex;align-items:center;gap:8px;margin-top:16px;font-size:14.5px;color:var(--ink)"><input type="checkbox" id="e-pri" ${t.pri?'checked':''} style="width:17px;height:17px"> 標記為重要</label>
      <div class="modal-btns"><button class="warn" id="m-del">刪除</button><button id="m-cancel">取消</button><button class="primary" id="m-ok">儲存</button></div>`;
    $overlay.classList.add('show');
    const $ck=document.getElementById('e-checks');
    const drawChecks=()=>{ $ck.innerHTML=checksHTML(checks); };
    drawChecks(); bindChecks($ck,checks,drawChecks);
    const addCk=()=>{ const i=document.getElementById('e-ck-in'); const v=i.value.trim(); if(!v)return; checks.push({id:'c'+Date.now()+Math.random().toString(36).slice(2,5),t:v,done:false}); i.value=''; drawChecks(); i.focus(); };
    document.getElementById('e-ck-add').onclick=addCk;
    document.getElementById('e-ck-in').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addCk();}};
    $modal.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>{ const v=b.dataset.plan; document.getElementById('e-plan').value=v==='x'?'':toInput(todayTs()+(+v)*dayMs); });
    $modal.querySelector('.tag-pick').onclick=e=>{const b=e.target.closest('[data-tag]');if(!b)return;const n=b.dataset.tag;if(sel.has(n)){sel.delete(n);b.style='box-shadow:none;border:1.5px solid var(--line)';}else{sel.add(n);b.style=`background:${tagColor(n)};color:#fff;box-shadow:none`;}};
    const segBind=(id,set)=>{document.getElementById(id).onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;set(b.dataset.v);$modal.querySelectorAll('#'+id+' button').forEach(x=>x.classList.toggle('on',x===b));};};
    segBind('e-dur',v=>dur=v?+v:null); segBind('e-rep',v=>rep=v||null);
    document.getElementById('m-ok').onclick=async()=>{
      t.title=document.getElementById('e-title').value.trim()||t.title;
      t.due=fromInput(document.getElementById('e-date').value);
      const de=document.getElementById('e-dend'); if(de){ const v=fromInput(de.value); t.dueEnd=(v!=null&&t.due!=null&&v>t.due)?v:null; }
      const tvv=document.getElementById('e-time').value; t.time=tvv?(()=>{const[h,m]=tvv.split(':').map(Number);return h*60+m;})():null;
      t.plan=fromInput(document.getElementById('e-plan').value); if(t.plan!=null&&t.plan===t.due)t.plan=null;
      t.duration=dur; t.repeat=rep; if(t.repeat&&t.due==null)t.due=todayTs();
      t.pri=document.getElementById('e-pri').checked;
      t.tags=[...sel]; t.goalId=document.getElementById('e-goal').value||null; t.checks=checks;
      t.note=document.getElementById('e-note').value.trim(); t.link=document.getElementById('e-link').value.trim();
      t.updated=Date.now(); closeModal(); render(); await persist(t);
    };
    document.getElementById('m-del').onclick=async()=>{closeModal();await softDelete(t);};
    document.getElementById('e-timer').onclick=async()=>{ if(!timers.some(x=>x.taskId===t.id))await startTimer(t.title,(t.tags||[])[0],t.id); closeModal(); view='log'; logDay=todayTs(); revealNext=true; render(); scrollTo({top:0}); };
  }
  else if(kind==='log'){
    const l=task;
    $modal.innerHTML=`<h2>編輯時間紀錄</h2>
      <label for="lg-text">做了什麼</label><input type="text" id="lg-text" value="${esc(l.text)}">
      <div class="two"><div><label for="lg-s">開始</label><input type="time" id="lg-s" value="${fmtTime(l.start)}"></div><div><label for="lg-e">結束</label><input type="time" id="lg-e" value="${fmtTime(Math.min(l.end,1439))}"></div></div>
      <label for="lg-tag">標籤</label><select id="lg-tag"><option value="">（未分類）</option>${liveTagsSorted().map(g=>`<option value="${esc(g.name)}" ${g.name===l.tag?'selected':''}>#${esc(g.name)}</option>`).join('')}</select>
      <div id="lg-msg" class="note"></div>
      <div class="modal-btns"><button class="warn" id="m-del">刪除</button><button id="m-cancel">取消</button><button class="primary" id="m-ok">儲存</button></div>`;
    $overlay.classList.add('show');
    const toMin=v=>{ if(!v)return null; const[h,m]=v.split(':').map(Number); return h*60+m; };
    document.getElementById('m-ok').onclick=async()=>{
      const s=toMin(document.getElementById('lg-s').value); let e=toMin(document.getElementById('lg-e').value);
      if(e===1439&&l.end===1440)e=1440;
      if(s==null||e==null||e<=s){ document.getElementById('lg-msg').textContent='結束時間要比開始晚'; return; }
      l.start=s; l.end=e; l.text=document.getElementById('lg-text').value.trim(); l.tag=document.getElementById('lg-tag').value||null; l.updated=Date.now();
      closeModal(); render(); await persistLog(l);
    };
    document.getElementById('m-del').onclick=async()=>{ l.deleted=true; l.updated=Date.now(); closeModal(); render(); await persistLog(l); showToast('已刪除這筆紀錄',async()=>{ l.deleted=false; l.updated=Date.now(); render(); await persistLog(l); }); };
  }
  else if(kind==='triage'){
    const draw=()=>{
      const list=alive().filter(isOverdue).sort(sortWhen);
      if(!list.length){
        $modal.innerHTML=`<div class="tri-done"><div class="big">✨</div><h2>清乾淨了！</h2><p class="note">逾期的事都處理好了，輕鬆多了吧。</p></div><div class="modal-btns"><button class="primary" id="m-cancel">好</button></div>`;
        document.getElementById('m-cancel').onclick=closeModal; chime(99); confetti(innerWidth/2,innerHeight/3,'gold'); return;
      }
      $modal.innerHTML=`<h2>🧹 整理逾期的事</h2><p class="note" style="margin:0 0 4px">還剩 <b>${list.length}</b> 件。做完了就打勾，還要做就排到某一天。</p>
        <div id="tri-list">${list.map(t=>`<div class="tri-row" data-id="${esc(t.id)}"><div class="tri-t">${esc(t.title)}</div><div class="tri-m">${[t.due!=null?`原本 ${fmtFull(t)}`:'',t.plan!=null&&t.plan!==t.due?`排在 ${fmtDue(t.plan)}`:'',(t.tags||[]).map(n=>'#'+esc(n)).join(' ')].filter(Boolean).join(' ・ ')}</div><div class="tri-acts"><button class="ok" data-a="done">✓ 完成了</button><button data-a="0">今天</button><button data-a="1">明天</button><button data-a="mon">下週一</button><button data-a="none">先不排</button><button class="rm" data-a="del">刪除</button></div></div>`).join('')}</div>
        <div class="modal-btns"><button class="primary" id="m-cancel">先這樣</button></div>`;
      document.getElementById('m-cancel').onclick=closeModal;
      document.getElementById('tri-list').onclick=async e=>{
        const b=e.target.closest('[data-a]'); if(!b)return; const row=b.closest('.tri-row'), t=tasks.find(x=>x.id===row.dataset.id); if(!t)return;
        const a=b.dataset.a, t0=todayTs();
        row.querySelectorAll('button').forEach(x=>x.disabled=true);
        if(a==='done'){ t.done=true; t.doneAt=t0; spawnNext(t); chime(0); buzz([12,30,12]); showPraise(pick(PRAISE)); }
        else if(a==='del'){ t.deleted=true; const nm=t.title.length>14?t.title.slice(0,14)+'…':t.title; showToast('已刪除「'+nm+'」',async()=>{ t.deleted=false; t.updated=Date.now(); await persist(t); render(); if($modal.querySelector('#tri-list,.tri-done'))draw(); }); }
        else if(a==='none'){ t.due=null; t.dueEnd=null; t.plan=null; }
        else { const target=a==='mon'?mondayOf(t0)+7*dayMs:t0+(+a)*dayMs; if(t.due!=null&&(t.dueEnd??t.due)<t0){ t.due=target; t.dueEnd=null; t.plan=null; } else t.plan=target; }
        t.updated=Date.now();
        if(!reduced()){ const hh=row.offsetHeight; row.style.overflow='hidden'; const an=row.animate([{height:hh+'px',opacity:1},{height:'0px',opacity:0,paddingTop:'0px',paddingBottom:'0px'}],{duration:260,easing:'ease-in',fill:'forwards'}); try{ await Promise.race([an.finished,new Promise(r=>setTimeout(r,320))]); }catch(_){} }
        await persist(t); render(); const sc=$modal.scrollTop; draw(); $modal.scrollTop=sc;
      };
    };
    draw(); $overlay.classList.add('show');
  }
  else if(kind==='whatsnew'){
    $modal.innerHTML=`<h2>✨ QuickDo 更新了</h2><div class="help-sec wn">
      <p>📊 <b>新的「回顧」分頁</b>：今天的一句話、⏳ 重要的事和考試倒數、🧹 一次整理逾期，還有每週完成幾件、時間花在哪、心情、12 週熱力圖、目標進展和下週截止。</p>
      <p>⏱ <b>計時連到待辦</b>：編輯待辦時按「▶ 用這件事開始計時」，結束時可以順手標記完成；投入的時間會累計在待辦和目標上。</p>
      <p>📅 <b>日曆</b>：標出考試，多天行程（像日本行）會畫成一條線。</p>
      <p>🎯 <b>目標</b>：勾掉里程碑有特效，整個目標完成會跳出徽章。</p>
      <p>💾 <b>備份提醒</b>：超過一週沒備份，右上 ⚙ 會出現小紅點。</p>
      <p>🔁 <b>重複的事</b>：很久才完成也只會排到今天，不會堆一串逾期。</p>
      <p>🌗 <b>深淺色</b>：預設跟隨手機設定，可以在 ⚙ 改。</p>
      <p>⌨️ <b>電腦版快捷鍵</b>：N 新增、/ 搜尋、1–6 切換分頁、T 回到今天、Esc 關閉。</p>
    </div><div class="modal-btns"><button class="primary" id="m-cancel">開始用</button></div>`;
    $overlay.classList.add('show');
  }  else if(kind==='pickgoal'){
    const opts=[['','（不歸屬目標）'],...liveGoals().map(g=>[g.id,(g.emoji||'🎯')+' '+shortTitle(g)])];
    $modal.innerHTML=`<h2>🎯 這筆要歸到哪個目標？</h2><div class="pick-list">${opts.map(([id,l])=>`<button type="button" class="pick ${(composer.goal||'')===id?'on':''}" data-gid="${esc(id)}">${esc(l)}</button>`).join('')}</div><div class="modal-btns"><button id="m-cancel">關閉</button></div>`;
    $overlay.classList.add('show');
    $modal.querySelector('.pick-list').onclick=e=>{const b=e.target.closest('[data-gid]');if(!b)return;composer.goal=b.dataset.gid||null;closeModal();renderQuick();};
  }
  else if(kind==='newgoal'){
    $modal.innerHTML=`<h2>新增長期目標</h2><div class="g-edit-head" style="margin-top:10px"><input type="text" id="ng-emoji" class="emoji-in" maxlength="4" value="🎯" aria-label="圖示"><input type="text" id="ng-title" placeholder="例如：日檢 N4、畢業專題、存到第一桶金"></div><div class="modal-btns"><button id="m-cancel">取消</button><button class="primary" id="m-ok">建立</button></div>`;
    $overlay.classList.add('show');
    const ti=document.getElementById('ng-title'); setTimeout(()=>ti.focus(),60);
    const ok=async()=>{ const v=ti.value.trim(); if(!v)return; const g=newGoal(v,document.getElementById('ng-emoji').value.trim()); goals.push(g); await persistGoal(g); render(); openModal('goal',g); };
    document.getElementById('m-ok').onclick=ok; ti.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok();}};
  }
  else if(kind==='goal'){
    const g=task;
    const refresh=(focusId)=>{ const sc=$modal.scrollTop; openModal('goal',g); $modal.scrollTop=sc; if(focusId){const f=document.getElementById(focusId); if(f)f.focus();} render(); };
    const st=goalStats(g); const steps=g.steps||(g.steps=[]);
    const pend=st.ts.filter(t=>!t.done).sort(sortWhen); const doneN=st.ts.length-pend.length;
    const link=safeUrl(g.link);
    $modal.innerHTML=`<div class="g-edit-head"><input type="text" id="g-emoji" class="emoji-in" maxlength="4" value="${esc(g.emoji||'🎯')}" aria-label="圖示"><input type="text" id="g-title" value="${esc(g.title)}" placeholder="目標名稱"></div>
      <div class="bar" style="margin:12px 0 5px"><div class="fill" style="width:${st.total?st.done/st.total*100:0}%"></div></div>
      <div class="g-sub">${st.done}/${st.total} 完成${goalMins(g)?` ・ 🕒 投入 ${fmtHM(goalMins(g))}`:''}${st.next?` ・ 下個節點：${fmtDue(st.next.due)}「${esc(st.next.title)}」`:''}</div>
      <label for="g-next">👉 下一個動作</label>
      <div class="row"><input type="text" id="g-next" value="${esc(g.next||'')}" placeholder="現在最該做的一件小事"><button type="button" class="mini-btn" id="g-next-add">放進待辦</button></div>
      <h3>🪜 里程碑／步驟 ・ ${steps.filter(s=>s.done).length}/${steps.length}</h3>
      <div id="g-steps">${checksHTML(steps)}</div>
      <div class="row"><input type="text" id="g-step-in" placeholder="新增步驟…"><button type="button" class="mini-btn" id="g-step-add">＋</button></div>
      <h3>📋 相關待辦 ・ 未完成 ${pend.length}${doneN?`，已完成 ${doneN}`:''}</h3>
      <div id="g-tasks">${pend.map(t=>`<div class="g-task" data-id="${esc(t.id)}"><button type="button" class="ck" aria-label="完成"></button><span class="g-task-t">${esc(t.title)}</span><span class="g-task-d ${isOverdue(t)?'late':''}">${when(t)!=null?fmtDue(when(t)):'未排程'}</span></div>`).join('')||'<div class="note">還沒有相關待辦</div>'}</div>
      <div class="row"><input type="text" id="g-task-in" placeholder="新增待辦（例：週五 交初稿 2h）"><button type="button" class="mini-btn" id="g-task-add">＋</button></div>
      <h3>📝 筆記</h3><textarea id="g-note" rows="9" placeholder="為什麼做、完成的樣子、待確認…">${esc(g.note||'')}</textarea>
      <label for="g-link">連結（Notion、雲端資料夾…）</label>
      <div class="row"><input type="text" id="g-link" value="${esc(g.link||'')}" placeholder="https://">${link?`<a class="mini-btn" href="${esc(link)}" target="_blank" rel="noopener">開啟</a>`:''}</div>
      <div class="modal-btns"><button class="warn" id="g-del">按住刪除目標</button><button class="primary" id="m-cancel">完成</button></div>`;
    $overlay.classList.add('show');
    for(const [id,k] of [['g-emoji','emoji'],['g-title','title'],['g-next','next'],['g-note','note'],['g-link','link']])
      document.getElementById(id).oninput=e=>{ g[k]=e.target.value; g.updated=Date.now(); persistGoalSoon(g); };
    document.getElementById('g-next-add').onclick=()=>{ const v=(g.next||'').trim(); if(!v)return; const t=addTask({...parse(v),title:parse(v).title||v,goal:g.id}); showToast('已放進待辦：'+t.title.slice(0,16)); refresh(); };
    document.getElementById('g-steps').onclick=e=>{
      const row=e.target.closest('.ck-row'); if(!row)return; const i=steps.findIndex(c=>c.id===row.dataset.cid); if(i<0)return;
      const was=goalStats(g);
      if(e.target.closest('.ck-x'))steps.splice(i,1);
      else if(e.target.closest('.ck')){ steps[i].done=!steps[i].done; if(steps[i].done){ buzz([14,30,14]); chime(1); showPraise('里程碑達成 🪜'); confetti(e.clientX,e.clientY,'burst'); } else buzz(8); }
      else return;
      g.updated=Date.now(); persistGoal(g); refresh(); goalDoneCheck(g,was);
    };
    const addStep=()=>{ const i=document.getElementById('g-step-in'); const v=i.value.trim(); if(!v)return; steps.push({id:'s'+Date.now()+Math.random().toString(36).slice(2,5),t:v,done:false}); g.updated=Date.now(); persistGoal(g); refresh('g-step-in'); };
    document.getElementById('g-step-add').onclick=addStep;
    document.getElementById('g-step-in').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addStep();}};
    document.getElementById('g-tasks').onclick=async e=>{ const row=e.target.closest('.g-task'); if(!row)return; const t=tasks.find(x=>x.id===row.dataset.id); if(!t)return;
      if(e.target.closest('.ck')){ await toggleDone(t,e.clientX,e.clientY); refresh(); } else openModal('edit',t); };
    const addGT=()=>{ const i=document.getElementById('g-task-in'); const p=parse(i.value); if(!p.title)return; addTask({...p,goal:g.id}); refresh('g-task-in'); };
    document.getElementById('g-task-add').onclick=addGT;
    document.getElementById('g-task-in').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addGT();}};
    holdToConfirm(document.getElementById('g-del'),()=>{ g.deleted=true; g.updated=Date.now(); persistGoal(g); closeModal(); render(); showToast('已刪除目標「'+shortTitle(g)+'」',async()=>{g.deleted=false;g.updated=Date.now();await persistGoal(g);render();}); });
  }
  else{
    $modal.innerHTML=`<h2>設定</h2>
      <h3>🎉 完成特效</h3>
      <label class="switch-row"><input type="checkbox" id="s-sound" ${soundOn?'checked':''}> 完成時播放音效</label>
      <h3>🌗 深淺色</h3>
      <div class="seg" id="s-theme">${[['system','跟隨系統'],['light','淺色'],['dark','深色']].map(([v,l])=>`<button type="button" data-v="${v}" class="${themePref===v?'on':''}">${l}</button>`).join('')}</div>
      <h3>💾 資料備份</h3>
      <p class="note${needBackup()?' due':''}" style="margin:0 0 4px">💾 ${lastBackup?`上次備份：${fmtAgo(lastBackup)}`:'還沒有備份過'}。新資料會依帳號同步，建議定期另存備份。</p>
      <div class="modal-btns" style="margin-top:4px"><button id="d-export">匯出備份</button></div>
      <p class="note">此版本由空白開始，不會讀取原工具的記錄或雲端設定。</p>
      <div id="data-msg"></div><h3>共用帳號同步</h3><p>此空白版只使用目前 Google 帳號的新工作區。待辦、目標、心情、筆記與工作記錄會依同意說明保存；離線或衝突時請保留此裝置並匯出備份。</p><div class="modal-btns"><button id="m-cancel">關閉</button></div>`;
    $overlay.classList.add('show');
    document.getElementById('s-sound').onchange=async e=>{ soundOn=e.target.checked; await Local.set('sound',soundOn); if(soundOn)chime(2); };
    document.getElementById('s-theme').onclick=async e=>{ const b=e.target.closest('[data-v]'); if(!b)return; themePref=b.dataset.v; applyTheme(); await Local.set('theme',themePref); $modal.querySelectorAll('#s-theme button').forEach(x=>x.classList.toggle('on',x===b)); };
    document.getElementById('d-export').onclick=()=>{ exportData(); const m=document.getElementById('data-msg'); m.textContent='已下載備份檔'; m.className='ok'; };



  }
  const c=document.getElementById('m-cancel'); if(c)c.onclick=closeModal;
}
document.getElementById('settings-btn').addEventListener('click',()=>openModal('settings'));
document.getElementById('help-btn').addEventListener('click',()=>openModal('help'));

/* ===================== 快捷鍵（電腦版） ===================== */
document.addEventListener('keydown',e=>{
  const typing=e.target.closest&&e.target.closest('input,textarea,select,[contenteditable="true"]');
  if(e.key==='Escape'){ if($overlay.classList.contains('show')){ closeModal(); e.preventDefault(); } else if(typing)e.target.blur(); return; }
  if(typing||e.ctrlKey||e.metaKey||e.altKey||$overlay.classList.contains('show'))return;
  const k=e.key.toLowerCase();
  const go=v=>{ if(v===view)return; view=v; prepView(); revealNext=true; render(); scrollTo({top:0}); };
  const focusInput=()=>{ if(view==='log')go('today'); setTimeout(()=>document.getElementById('input').focus(),30); };
  if(k==='n'){ e.preventDefault(); focusInput(); }
  else if(k==='/'){ e.preventDefault(); if(view==='all')document.getElementById('search').focus(); else focusInput(); }
  else if(/^[1-6]$/.test(k))go(['today','log','week','review','all','goals'][+k-1]);
  else if(k==='t'){ const d=new Date(); focusTs=todayTs(); logDay=todayTs(); weekTs=mondayOf(todayTs()); reviewTs=mondayOf(todayTs()); calMonth=new Date(d.getFullYear(),d.getMonth(),1); revealNext=true; render(); }
  else if(e.key==='?')openModal('help');
});

/* 隔天再打開（App 放在背景過夜）時，自動跳回新的「今天」 */
let lastToday=todayTs();
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)return;
  const t=todayTs(); if(t===lastToday)return;
  if(focusTs===lastToday)focusTs=t;
  if(logDay===lastToday)logDay=t;
  if(weekTs===mondayOf(lastToday))weekTs=mondayOf(t);
  if(reviewTs===mondayOf(lastToday))reviewTs=mondayOf(t);
  const d=new Date(); calMonth=new Date(d.getFullYear(),d.getMonth(),1);
  lastToday=t; revealNext=true; render();
});

/* ===================== 啟動 ===================== */
(function init(){const d=new Date();calMonth=new Date(d.getFullYear(),d.getMonth(),1);focusTs=todayTs();})();
(async()=>{
  tasks=await Local.get('tasks',[]);
  tags=await Local.get('tags',[]);
  goals=await Local.get('goals',[]);
  moods=await Local.get('moods',{});
  memo=await Local.get('memo',{text:'',upd:0});
  logs=await Local.get('logs',[]);
  timers=await Local.get('timers',null);
  if(!Array.isArray(timers)){ const old=await Local.get('timer',null); timers=old?[{id:'t'+old.startMs,...old}]:[]; }
  soundOn=await Local.get('sound',true);
  lastBackup=await Local.get('lastBackup',null);
  backupSnooze=await Local.get('backup-snooze',0);
  reviewSeen=await Local.get('review-seen',0);
  lastSyncOk=await Local.get('last-sync-ok',0);
  Cloud.cfg=await Local.get('settings',{url:'',key:''});
  themePref=await Local.get('theme','system'); applyTheme();
  if(migrate()){await Local.set('tasks',tasks);await Local.set('tags',tags);await Local.set('goals',goals);}
  renderQuick(); render();
  if(Cloud.enabled)fullSync();
  const seenHelp=await Local.get('seen-help-3',false), seenNew=await Local.get('seen-v5',false);
  if(!seenHelp){ await Local.set('seen-help-3',true); await Local.set('seen-v5',true); }
  else if(!seenNew){ await Local.set('seen-v5',true); }
  // 請瀏覽器把資料當成重要資料保存，空間不足時不要自動清掉
  try{ if(navigator.storage&&navigator.storage.persist&&!(await navigator.storage.persisted()))navigator.storage.persist(); }catch(e){}
})();
