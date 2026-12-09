/* ================= 教師端 ================= */
let TSel=null,TRecs=[],RP=null,remoteRecs=[];
const STAGE={read:'閱讀中',check:'過關挑戰',key:'收集重點卡',boss:'總挑戰',end:'完成'};
function loadRecs(cls){
  const local=store.keys(window.hubReadplusPrefix?hubReadplusPrefix(cls):'toefu.readplus.locked:').map(k=>store.get(k)).filter(Boolean);
  const map={};[...local,...remoteRecs.filter(r=>r.cls===cls)].forEach(r=>{const k=r.sid;if(!map[k]||(r.lastActive||0)>(map[k].lastActive||0))map[k]=r});
  return Object.values(map)}
async function pullRemote(cls){if(!CONFIG.live.url)return;try{const r=await fetch(CONFIG.live.url+(CONFIG.live.url.includes('?')?'&':'?')+'cls='+encodeURIComponent(cls));const j=await r.json();remoteRecs=Array.isArray(j)?j:(j.records||[])}catch(e){}}

function alertsOf(r){
  const a=[],g=[];const L=lessonOf(r.lesson);const live=Date.now()-(r.lastActive||0)<12000;
  if(!r.done&&!live&&r.trail&&r.trail.length)a.push(['idle','超過 12 秒沒有動作']);
  const pace=slowPaceOf(r);
  if(r.stage==='read'&&pace.rows[r.para]&&pace.rows[r.para].slow)a.push(['slow','第 '+(r.para+1)+' 段停留較久'])
  const cur=r.cp&&r.cp[r.para];
  if(r.stage==='check'&&cur&&cur.tries.length&&!cur.solved)a.push(['wrong',cur.tries.length>=2?'第 '+(r.para+1)+' 關答錯 2 次':'第 '+(r.para+1)+' 關答錯，正在看提示']);
  if(r.stage==='boss'){const b=r.boss[r.boss_i];if(b&&b.tries.length&&!b.solved)a.push(['wrong','總挑戰答錯 '+b.tries.length+' 次'])}
  const over=[...(r.cp||[]),...(r.boss||[])].filter(x=>x.conf==='high'&&x.firstOk===false).length;if(over>=2)g.unshift('!很確定卻答錯 '+over+' 題');
  const back=(r.cp||[]).filter(x=>x.hint2&&x.solved&&!x.firstOk).length;if(back)g.push('回課文找後答對 '+back+' 題');
  if((r.regress||[]).length)g.push('回看 '+r.regress.length+' 次');
  return{a,g,live}}
function progressOf(r){const tot=r.nParas+r.nBoss;let d=r.stage==='end'?tot:r.stage==='boss'?r.nParas+r.boss_i:r.para;return Math.min(1,d/tot)}

let TSig='';
function renderTeacher(force){
  const cls=clean($('tCls').value)||'demo';TRecs=loadRecs(cls);
  const sig=cls+'|'+TSel+'|'+TRecs.map(r=>r.sid+':'+r.stage+':'+r.para+':'+r.boss_i+':'+(r.events||[]).length+':'+Math.round((r.lastActive||0)/5000)+':'+(r.trail||[]).length).join(',');
  if(!force&&sig===TSig)return;TSig=sig;
  const sorted=[...TRecs].sort((x,y)=>{const ax=alertsOf(x).a.length,ay=alertsOf(y).a.length;return (ay-ax)||((x.done?1:0)-(y.done?1:0))||String(x.sid).localeCompare(String(y.sid),'zh',{numeric:true})});
  $('tStatus').textContent=TRecs.length?('共 '+TRecs.length+' 位｜完成 '+TRecs.filter(r=>r.done).length+' 位｜需要協助 '+TRecs.filter(r=>alertsOf(r).a.length).length+' 位'):'';
  $('tGrid').innerHTML=sorted.length?sorted.map(r=>{const {a,g,live}=alertsOf(r);const L=lessonOf(r.lesson);
    const where=r.stage==='end'?'完成':r.stage==='boss'?'總挑戰 '+(r.boss_i+1)+'/'+r.nBoss:'第 '+(r.para+1)+' 段・'+STAGE[r.stage];
    return '<div class="scard'+(a.length?' alert':'')+(TSel===r.sid?' sel':'')+'" data-sid="'+esc(r.sid)+'"><div class="id"><span class="live'+(live&&!r.done?' on':'')+'"></span>'+esc(r.sid)+(r.demo?' <span class="tag">模擬</span>':'')+'</div>'+
      '<div class="stage">'+L.icon+' '+esc(L.title)+'｜'+where+'</div><div class="prog"><i style="width:'+Math.round(progressOf(r)*100)+'%"></i></div>'+
      '<div class="chips"><span class="chip">⭐ '+r.stars+'　✨ '+r.strat+'</span>'+a.map(x=>'<span class="chip a">'+esc(x[1])+'</span>').join('')+g.map(x=>x[0]==='!'?'<span class="chip o">'+esc(x.slice(1))+'</span>':'<span class="chip g">'+esc(x)+'</span>').join('')+'</div></div>'}).join('')
    :'<p class="muted">這個班級還沒有學生資料。請另開分頁進入學生端，輸入相同班級代碼開始閱讀。</p>';
  $('tGrid').querySelectorAll('.scard').forEach(c=>c.onclick=()=>{TSel=c.dataset.sid;renderTeacher(true);openDetail()});
  if(TSel&&RP&&!RP.playing)refreshDetailStats()}

/* ---------- 單一學生：閱讀重播 ---------- */
function openDetail(){
  const r=TRecs.find(x=>x.sid===TSel);if(!r)return;const L=lessonOf(r.lesson);
  $('tDetail').classList.remove('hidden');
  $('tDetail').innerHTML='<div class="detail"><div><div class="top"><h2 style="margin:0">'+esc(r.sid)+'　'+L.icon+' '+esc(L.title)+'</h2><span class="sp"></span><button class="small ghost" id="dClose">關閉</button></div>'+
    '<div class="ctrl"><button class="small" id="rPlay">▶ 重播閱讀過程</button><select id="rSpd"><option value="1">1 倍速</option><option value="4" selected>4 倍速</option><option value="10">10 倍速</option></select><input type="range" id="rPos" min="0" max="1000" value="1000"><span class="small muted" id="rTime"></span></div>'+
    '<div id="replayBox" class="'+L.level+'"><canvas id="replayCanvas"></canvas>'+L.paras.map((p,i)=>'<p class="para" data-p="'+i+'"><span class="n">'+(i+1)+'</span>'+ez(p.t)+'</p>').join('')+'</div>'+
    '<p class="note" id="rCap">藍線是指讀的路徑，橘點是目前位置；顏色越深，表示那裡停留越久。</p></div>'+
    '<div><div class="panel"><h3>各段停留</h3><div class="bars" id="dBars"></div><h3 style="margin-top:14px">過關紀錄</h3><div id="dLog"></div>'+
    '<h3 style="margin-top:14px">本次閱讀統整</h3><button class="small" id="dRep">'+(r.done?'產生統整報告':'完成後可產生報告')+'</button><div id="dReport" class="report"></div></div></div></div>';
  $('dClose').onclick=()=>{TSel=null;$('tDetail').classList.add('hidden');if(RP)RP.playing=false;renderTeacher(true)};
  $('dRep').disabled=!r.done;$('dRep').onclick=()=>makeReport(r);
  RP={r,L,pos:1,playing:false,spd:4};
  $('rSpd').onchange=()=>RP.spd=+$('rSpd').value;
  $('rPos').oninput=()=>{RP.pos=$('rPos').value/1000;RP.playing=false;$('rPlay').textContent='▶ 重播閱讀過程';drawReplay()};
  $('rPlay').onclick=()=>{if(RP.playing){RP.playing=false;$('rPlay').textContent='▶ 重播閱讀過程';return}if(RP.pos>=1)RP.pos=0;RP.playing=true;$('rPlay').textContent='⏸ 暫停';let last=performance.now();
    const dur=Math.max(1,duration(RP.r));const step=n=>{if(!RP||!RP.playing)return;RP.pos=Math.min(1,RP.pos+(n-last)*RP.spd/dur);last=n;$('rPos').value=Math.round(RP.pos*1000);drawReplay();if(RP.pos<1)requestAnimationFrame(step);else{RP.playing=false;$('rPlay').textContent='▶ 重播閱讀過程'}};requestAnimationFrame(step)};
  refreshDetailStats();setTimeout(drawReplay,30);$('tDetail').scrollIntoView({behavior:'smooth'})}
function refreshDetailStats(){
  const r=TRecs.find(x=>x.sid===TSel);if(!r||!$('dBars'))return;if(RP)RP.r=r;const L=lessonOf(r.lesson),pace=slowPaceOf(r);
  const mx=Math.max(1,...r.dwell),C=CONFIG.slow;
  $('dBars').innerHTML=r.dwell.map((d,i)=>{const q=pace.rows[i],tip='門檻每字 '+q.threshold.toFixed(2)+' 秒'+(q.provisional?'（暫定固定值）':'');return '<div class="row" title="'+tip+'"><span>第 '+(i+1)+' 段</span><span class="b"><i class="'+(q.slow?'hot':'')+'" style="width:'+Math.round(d/mx*100)+'%"></i></span><span>'+Math.round(d/1000)+' 秒</span></div>'}).join('')+
    '<p class="note">第 1、2 段或資料不足時，暫定門檻為每字 '+C.fixed[L.level].toFixed(2)+' 秒。第 3 段起，依自己先前已讀完且停留至少 '+(C.minDwellMs/1000)+' 秒的段落速度計算。橘色表示超過該段門檻。回看 '+(r.regress||[]).length+' 次'+((r.regress||[]).length?'（'+r.regress.slice(-4).map(x=>'第 '+(x.from+1)+'→'+(x.to+1)+' 段').join('、')+'）':'')+'</p>';
  const confT={low:'😟 不太確定',mid:'🙂 有點確定',high:'😄 很確定'};
  const rows=(r.cp||[]).map((c,i)=>{const res=!c.tries.length?'—':c.firstOk?'✓ 第一次答對':c.solved?'✓ 第 '+c.tries.length+' 次答對':c.shown?'看了答案':'作答中';
    return '<tr><td>第 '+(i+1)+' 關</td><td>'+res+'</td><td>'+(confT[c.conf]||'')+'</td><td>'+(c.hint2?'回原文':c.hint1?'提示':'')+'</td><td>'+(c.keyHit==null?'':c.keyHit?'找到重點句':'看示範')+'</td></tr>'}).join('')+
   (r.boss||[]).map((b,i)=>{const res=!b.tries.length?'—':b.firstOk?'✓ 第一次答對':b.solved?'✓ 第 '+b.tries.length+' 次答對':b.tries.length>=3?'看了參考說法':'作答中';
    const by=b.tries.length?b.tries[b.tries.length-1].by==='ai'?'AI 批改':'關鍵詞比對（暫定）':'';
    return '<tr><td>總挑戰 '+(i+1)+'</td><td>'+res+'</td><td>'+(confT[b.conf]||'')+'</td><td>'+(b.hints?'提示 '+b.hints+' 層':'')+'</td><td class="small">'+by+'</td></tr>'}).join('');
  $('dLog').innerHTML='<table class="log"><tr><th></th><th>結果</th><th>信心</th><th>協助</th><th>重點句</th></tr>'+rows+'</table>';
  if(!RP||!RP.playing)drawReplay()}
function zyAt(r,t){let z=!!r.zy0;for(const e of r.events||[]){if(e.t>t)break;if(e.type==='zy')z=!!e.on}return z}
function drawReplay(){
  if(!RP||!$('replayCanvas'))return;const box=$('replayBox'),cv=$('replayCanvas');
  box.classList.toggle('zy',zyAt(RP.r,RP.pos*duration(RP.r)));
  const W=box.scrollWidth,H=box.scrollHeight,dpr=window.devicePixelRatio||1;
  cv.style.width=W+'px';cv.style.height=H+'px';cv.width=W*dpr;cv.height=H*dpr;const ctx=cv.getContext('2d');ctx.scale(dpr,dpr);ctx.clearRect(0,0,W,H);
  const P=[...box.querySelectorAll('.para')].map(el=>({x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight}));
  const r=RP.r,tr=r.trail||[],dur=duration(r),tNow=RP.pos*dur;
  const pts=[];for(const s of tr){if(s[0]>tNow)break;const p=P[s[1]];if(!p)continue;pts.push([p.x+s[2]*p.w,p.y+s[3]*p.h,s[0],s[1]])}
  // 停留熱度：每段被指的時間（到目前為止）
  const heat=P.map(()=>0);for(let i=1;i<pts.length;i++){const dt=Math.min(pts[i][2]-pts[i-1][2],CONFIG.idleSec*1000);heat[pts[i-1][3]]+=dt}
  const hm=Math.max(1,...heat);P.forEach((p,i)=>{ctx.fillStyle='rgba(224,134,79,'+(0.04+0.22*heat[i]/hm).toFixed(3)+')';ctx.fillRect(p.x,p.y,p.w,p.h)});
  ctx.lineWidth=2;ctx.lineJoin='round';
  for(let i=1;i<pts.length;i++){const age=(tNow-pts[i][2])/1000;const a=Math.max(.12,1-age/12);if(pts[i][2]-pts[i-1][2]>1500)continue;ctx.strokeStyle='rgba(58,110,165,'+a.toFixed(2)+')';ctx.beginPath();ctx.moveTo(pts[i-1][0],pts[i-1][1]);ctx.lineTo(pts[i][0],pts[i][1]);ctx.stroke()}
  if(pts.length&&RP.playing){const q=pts[pts.length-1];if(q[1]<box.scrollTop+40||q[1]>box.scrollTop+box.clientHeight-40)box.scrollTop=Math.max(0,q[1]-box.clientHeight/2)}
  if(pts.length){const q=pts[pts.length-1];ctx.fillStyle='#e9a23b';ctx.beginPath();ctx.arc(q[0],q[1],7,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()}
  // 目前時間點的事件
  const evs=(r.events||[]).filter(e=>e.t<=tNow),e=evs[evs.length-1];
  const desc=e?({start:'開始',read:'開始讀第 '+(e.para+1)+' 段',check_open:'第 '+(e.para+1)+' 關挑戰',answer:'第 '+(e.para+1)+' 關作答：'+(e.ok?'答對':'答錯'),hint:'看提示（第 '+e.level+' 層）',check_done:'第 '+(e.para+1)+' 關結束',key:'點選重點句'+(e.hit?'（找到了）':''),boss_open:'總挑戰 '+(e.i+1),boss_answer:'總挑戰作答：'+(e.ok?'答對':'答錯'),end:'完成',tts:'聽朗讀',zy:'注音'+(e.on?'開':'關')}[e.type]||e.type):'';
  $('rTime').textContent=fmtS(tNow)+' / '+fmtS(dur);$('rCap').textContent=(desc?'此時：'+desc+'。':'')+'藍線是指讀的路徑，橘點是目前位置；段落底色越深，表示停留越久。'}

/* ---------- 統整報告：有 AI 就請 AI 寫；沒有就用規則產生，每一句都附上依據 ---------- */
function ruleReport(s){
  const P=s.paragraphs,slow=P.filter(p=>p.slow),first=P.filter(p=>p.check.firstOk).length,back=P.filter(p=>p.check.backToText&&!p.check.firstOk),key=P.filter(p=>p.keySentenceFound).length;
  const wrongSlow=slow.filter(p=>p.check.firstOk===false),okSlow=slow.filter(p=>p.check.firstOk);
  const integ=s.integration.filter(x=>x.firstOk).length;
  let t='';
  t+='<h4>一、閱讀過程</h4>共用 '+fmtS(s.totalSec*1000)+'。第 1、2 段或資料不足時使用暫定固定門檻，其餘依自己前面段落的速度計算。';
  if(slow.length){
    const evidence=slow.map(p=>'第 '+p.n+' 段（每字 '+p.secPerChar.toFixed(2)+' 秒，門檻 '+p.slowThresholdSecPerChar.toFixed(2)+' 秒'+(p.provisional?'，暫定':'')+'）');
    t+=evidence.join('、')+'停留較久。';
  }else t+='沒有段落超過各自的停留門檻。';
  t+=s.regressions.length?'回看 '+s.regressions.length+' 次，例如從第 '+s.regressions[0].from+' 段回到第 '+s.regressions[0].to+' 段。':'沒有回看前面的段落。';
  t+='\n<h4>二、理解表現</h4>每段過關題第一次答對 '+first+' / '+P.length+' 題；統整全文的總挑戰第一次答對 '+integ+' / '+s.integration.length+' 題。';
  if(wrongSlow.length)t+='第 '+wrongSlow.map(p=>p.n).join('、')+' 段停留較久，過關題也沒有第一次答對，這幾段可能是理解卡住的地方。';
  if(okSlow.length)t+='第 '+okSlow.map(p=>p.n).join('、')+' 段停留較久但第一次就答對，較可能是在仔細處理，不一定是困難。';
  t+='找出重點句 '+key+' / '+P.length+' 段'+(key<P.length/2?'，找段落重點仍需練習。':'。');
  t+='\n<h4>三、自我監控</h4>';
  t+=s.calibration.hi?'說「很確定」的 '+s.calibration.hi+' 題中，有 '+s.calibration.hiWrong+' 題第一次答錯'+(s.calibration.hiWrong>=2?'，可能有高估自己的情形。':'。'):'沒有選「很確定」。';
  t+=s.calibration.lo?'說「不太確定」的 '+s.calibration.lo+' 題中，答對 '+s.calibration.loRight+' 題'+(s.calibration.loRight>=2?'，可能低估自己。':'。'):'';
  t+=back.length?'答錯後會使用「回原文」並改正（第 '+back.map(p=>p.n).join('、')+' 關），是好的修補策略。':'答錯時較少主動使用「回原文」。';
  t+='\n<h4>四、建議下一步</h4>';
  const sug=[];if(wrongSlow.length)sug.push('和學生一起重讀第 '+wrongSlow[0].n+' 段，請他說說哪一句看不懂');
  if(s.calibration.hiWrong>=2)sug.push('請學生在說「很確定」前，先指出課文中的證據句');
  if(key<P.length/2)sug.push('練習「找段落重點」：先刪掉舉例，再找總結的句子');
  if(integ<s.integration.length)sug.push('統整題需要把兩段連起來，可用比較表幫學生整理');
  if(!sug.length)sug.push('可提供較長或較難的文章，練習跨段落的推論');
  t+=sug.map(x=>'・'+x).join('\n');
  t+='\n<p class="note">以上依本次紀錄自動整理：停留與回看只是線索，不代表一定不懂；請搭配課堂觀察判斷。</p>';
  return t}
async function makeReport(r){
  const s=summaryOf(r);$('dReport').innerHTML='<p class="muted">整理中…</p>';
  const j=await callAI({task:'report',summary:s},CONFIG.ai.reportTimeoutMs);
  if(j&&j.report){$('dReport').innerHTML='<span class="tag">AI 統整</span>\n'+esc(j.report)+'<p class="note">AI 依本次紀錄整理，請老師確認。</p>'}
  else $('dReport').innerHTML='<span class="tag">系統範本（未接 AI）</span>'+ruleReport(s)}
function classReport(){
  const cls=clean($('tCls').value)||'demo',rs=loadRecs(cls).filter(r=>r.done);
  if(!rs.length){showModal('<h3>全班統整報告</h3><p>還沒有完成的學生。</p><button id="mClose">關閉</button>');return}
  const L=lessonOf(rs[0].lesson),same=rs.filter(r=>r.lesson===rs[0].lesson),n=L.paras.length;
  const fail=Array(n).fill(0),slow=Array(n).fill(0);same.forEach(r=>{const pace=slowPaceOf(r);r.cp.forEach((c,i)=>{if(c.firstOk===false)fail[i]++;if(pace.rows[i].slow)slow[i]++})});
  const worst=fail.map((f,i)=>[f,i]).sort((a,b)=>b[0]-a[0])[0];
  const follow=same.filter(r=>{const s=summaryOf(r);return s.paragraphs.filter(p=>p.check.firstOk===false).length>=2||s.calibration.hiWrong>=2});
  const bossFail=L.boss.map((q,i)=>same.filter(r=>r.boss[i].firstOk===false).length);
  showModal('<h3>全班統整報告：'+L.icon+' '+esc(L.title)+'（完成 '+same.length+' 人）</h3><span class="tag">系統範本</span>'+
   '<div class="report"><h4>哪一段最需要再教？</h4>'+(worst[0]?'第 '+(worst[1]+1)+' 段的過關題，有 '+worst[0]+' 人第一次答錯；'+'停留較久的人數依段落為：'+slow.map((x,i)=>'第'+(i+1)+'段 '+x+' 人').join('、')+'。':'各段過關題大多第一次就答對。')+
   '\n<h4>統整題</h4>'+L.boss.map((q,i)=>esc(q.proc)+'：'+bossFail[i]+' 人第一次答錯').join('；')+'。'+
   '\n<h4>建議個別關心</h4>'+(follow.length?follow.map(r=>esc(r.sid)).join('、')+'（2 關以上第一次答錯，或很確定卻答錯 2 題以上）':'沒有需要特別關心的學生。')+'</div>'+
   '<p class="note">接上 AI 後，可改由 AI 撰寫全班報告；每個判斷都附上依據，方便老師檢查。</p><button id="mClose">關閉</button>')}
function showModal(h){$('modalCard').innerHTML=h;$('modal').classList.remove('hidden');$('mClose').onclick=()=>$('modal').classList.add('hidden')}

/* ---------- 啟動與切換 ---------- */
let tTimer=null;
function route(){const hsh=location.hash,t=hsh==='#teacher',s=hsh==='#student'||(S&&!t&&hsh!=='#home');
  $('teacher').classList.toggle('hidden',!t);$('student').classList.toggle('hidden',!s);$('home').classList.toggle('hidden',t||s);if(!t&&!s)window.scrollTo(0,0);
  clearInterval(tTimer);if(t){renderTeacher(true);tTimer=setInterval(async()=>{await pullRemote(clean($('tCls').value)||'demo');renderTeacher()},2000)}}
window.addEventListener('hashchange',route);
if(bc)bc.onmessage=m=>{if(location.hash==='#teacher'&&m.data&&m.data.cls===(clean($('tCls').value)||'demo'))renderTeacher()};
window.addEventListener('storage',e=>{if(location.hash==='#teacher'&&e.key&&e.key.startsWith('toefu.readplus.v1:'))renderTeacher()});
$('btnGo').onclick=startGame;
$('mStart').innerHTML='<div class="bounce">'+mascot('happy',170)+'</div>';
$('tCls').onchange=()=>{TSel=null;$('tDetail').classList.add('hidden');renderTeacher(true)};
$('tClear').onclick=()=>{const cls=clean($('tCls').value)||'demo';store.keys(window.hubReadplusPrefix?hubReadplusPrefix(cls):'toefu.readplus.locked:').forEach(store.del);TSel=null;$('tDetail').classList.add('hidden');renderTeacher(true)};
$('tClassReport').onclick=classReport;
window.addEventListener('resize',()=>{if(RP)drawReplay()});
route();
window.__rp9={CONFIG,lessonOf,get S(){return S},summaryOf,ruleReport,slowPaceOf,loadRecs};
