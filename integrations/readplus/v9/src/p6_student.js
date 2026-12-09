/* ================= 學生端 ================= */
let L=null,S=null,tick=null,pubT=0,lastSample=0,lastMove=0,ptrPara=-1,pend=null;
const T=()=>Math.round(performance.now()-S._t0);
function ev(type,extra){S.events.push(Object.assign({t:T(),type,para:S.para},extra||{}));publish()}

function newSession(cls,sid,key,zy){
  L=lessonOf(key);const n=L.paras.length;
  S={v:VERSION,cls,sid,lesson:key,zy:!!zy,zy0:!!zy,title:L.title,startedAt:new Date().toISOString(),_t0:performance.now(),
     stage:'read',para:0,nParas:n,nBoss:L.boss.length,boss_i:0,
     dwell:Array(n).fill(0),regress:[],trail:[],events:[],
     cp:L.check.map(()=>({tries:[],conf:null,hint1:false,hint2:false,shown:false,solved:false,firstOk:null,keyPick:null,keyHit:null})),
     boss:L.boss.map(()=>({tries:[],conf:null,hints:0,solved:false,firstOk:null})),
     order:L.check.map(c=>shuffle(c.opts.map((_,i)=>i))),
     stars:0,strat:0,lastActive:Date.now(),done:false,ai:!!CONFIG.ai.url}}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/* ---------- 同步給教師端 ---------- */
function snapshot(){const o=Object.assign({},S);delete o._t0;o.t=T();o.lastActive=Date.now();return o}
function publish(force){
  if(!S)return;const nowMs=Date.now();if(!force&&nowMs-pubT<900)return;pubT=nowMs;
  const rec=snapshot();
  if(window.hubReadplusCapture)hubReadplusCapture(S,!!force);
  if(rec.trail.length>24000)rec.trail=rec.trail.slice(-24000);
  if(!store.set(recKey(S.cls,S.sid),rec)){rec.trail=rec.trail.slice(-6000);store.set(recKey(S.cls,S.sid),rec)}
  try{bc&&bc.postMessage({type:'u',cls:S.cls,sid:S.sid})}catch(e){}
  if(CONFIG.live.url){try{fetch(CONFIG.live.url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task:'live',record:rec}),keepalive:true}).catch(()=>{})}catch(e){}}
}

/* ---------- 指讀紀錄：段落相對座標，方便在老師的螢幕上重建 ---------- */
function paraAt(x,y){const ps=$('text').querySelectorAll('.para');for(const el of ps){const r=el.getBoundingClientRect();if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)return{p:+el.dataset.p,rx:(x-r.left)/r.width,ry:(y-r.top)/r.height}}return null}
function onPointer(e){
  if(!S||S.done)return;const pt=e.touches?e.touches[0]:e;if(!pt)return;
  lastMove=performance.now();S.lastActive=Date.now();
  const h=paraAt(pt.clientX,pt.clientY),p=h?h.p:-1;
  if(h&&lastMove-lastSample>=CONFIG.sampleMs){lastSample=lastMove;S.trail.push([T(),h.p,+h.rx.toFixed(3),+h.ry.toFixed(3)])}
  if(p!==ptrPara){
    if(p>=0&&ptrPara>=0&&p<ptrPara)pend={from:ptrPara,to:p,at:lastMove};else pend=null;
    ptrPara=p}
  if(pend&&p===pend.to&&lastMove-pend.at>=CONFIG.regressMs){S.regress.push({t:T(),from:pend.from,to:pend.to,stage:S.stage});pend=null;publish()}
}
function startTick(){clearInterval(tick);let last=performance.now();
  tick=setInterval(()=>{const n=performance.now(),dt=n-last;last=n;if(!S||S.done)return;
    if(ptrPara>=0&&n-lastMove<CONFIG.idleSec*1000)S.dwell[ptrPara]+=dt;
    if(pend&&ptrPara===pend.to&&n-pend.at>=CONFIG.regressMs){S.regress.push({t:T(),from:pend.from,to:pend.to,stage:S.stage});pend=null}
    publish()},250)}

/* ---------- 版面 ---------- */
function renderPath(){
  let h='';for(let i=0;i<S.nParas;i++){const cls=S.stage==='read'||S.stage==='check'||S.stage==='key'?(i<S.para?'done':i===S.para?'now':''):'done';h+=(i?'<span class="ln"></span>':'')+'<span class="st '+cls+'">'+(i+1)+'</span>'}
  const bcls=S.stage==='boss'?'now':S.stage==='end'?'done':'';
  h+='<span class="ln"></span><span class="st boss '+bcls+'">🏁 總挑戰</span>';
  $('path').innerHTML=h;
  $('hudStars').classList.remove('hidden');$('hudStars').textContent='⭐ '+S.stars+'　✨ '+S.strat}
function renderText(opts){
  opts=opts||{};const upto=S.stage==='boss'||S.stage==='end'?S.nParas-1:S.para;
  const box=$('text');box.className=L.level;
  let h='';for(let i=0;i<=upto;i++){
    const cls=S.stage==='boss'?'':i<S.para?'past':'cur';
    const sents=splitSent(L.paras[i].t);
    h+='<p class="para '+cls+'" data-p="'+i+'"><span class="n">'+(i+1)+'</span>'+sents.map((s,k)=>{
      let inner=ez(s);const f=opts.mark&&opts.mark.p===i?opts.mark.find:null;
      if(f&&s.includes(f)){const a=zyAnn(s),i0=Array.from(s.slice(0,s.indexOf(f))).length,i1=i0+Array.from(f).length;inner=esc(a.slice(0,i0).join(''))+'<mark>'+esc(a.slice(i0,i1).join(''))+'</mark>'+esc(a.slice(i1).join(''))}
      const extra=(opts.chosen&&opts.chosen.p===i&&opts.chosen.k===k?' chosen':'')+(opts.model&&opts.model.p===i&&opts.model.k===k?' model':'');
      return '<span class="sent'+extra+'" data-k="'+k+'">'+inner+'</span>'}).join('')+'</p>'}
  box.innerHTML=h}
function say(mood,html){return '<div class="bubble"><div class="'+(mood==='cheer'||mood==='happy'?'bounce':'')+'">'+mascot(mood,100)+'</div><div class="say">'+html+'</div></div>'}
function scrollToPara(i){const el=$('text').querySelector('.para[data-p="'+i+'"]');if(el)el.scrollIntoView({behavior:'smooth',block:'center'})}

/* ---------- 流程：讀一段 → 過關題 → 收集重點卡 → 下一段 ---------- */
function startGame(){
  if(!window.hubReadplusCanPlay||!hubReadplusCanPlay())return;
  if(S&&window.hubReadplusFinish)hubReadplusFinish(S);
  const cls=clean($('inCls').value)||'demo';let sid=clean($('inSid').value);
  if(!sid){sid='r'+Math.random().toString(36).slice(2,6);}
  newSession(cls,sid,$('inLesson').value,$('inZy').checked);if(!hubReadplusBegin(S))return;applyZy();
  $('sStart').classList.add('hidden');$('sPlay').classList.remove('hidden');
  document.addEventListener('mousemove',onPointer,{passive:true});document.addEventListener('touchmove',onPointer,{passive:true});document.addEventListener('pointermove',onPointer,{passive:true});
  startTick();ev('start',{lesson:S.lesson,ai:S.ai});showRead()}
function showRead(){
  S.stage='read';renderPath();renderText();scrollToPara(S.para);ev('read');
  const tts=localVoice()?'<button class="tts" id="bTts">🔊 唸這段給我聽</button>':'';
  $('panel').innerHTML='<h3>第 '+(S.para+1)+' 段</h3>'+say('idle',S.para===0?'用手指或滑鼠<b>指著正在讀的字</b>，一個字一個字讀。讀完這一段，再按下面的按鈕。':'很好！繼續讀第 '+(S.para+1)+' 段。前面的段落還在上面，需要時可以回去看。')+
    '<div class="opts">'+tts+'</div><button id="bReady" style="width:100%">讀好了，去挑戰！</button>';
  if($('bTts'))$('bTts').onclick=()=>{speak(L.paras[S.para].t);ev('tts')};
  $('bReady').onclick=showCheck}
function showCheck(){
  S.stage='check';renderPath();ev('check_open');
  const c=L.check[S.para],st=S.cp[S.para],ord=S.order[S.para];
  let sel=null,conf=st.conf;
  const draw=(fb)=>{
    const opts=ord.map(i=>{const tried=st.tries.includes(i);return '<button class="choice'+(tried?' wrong':'')+(sel===i?' sel':'')+'" data-i="'+i+'"'+(tried||st.solved?' disabled':'')+'>'+ez(c.opts[i])+'</button>'}).join('');
    const confRow=st.tries.length?'':'<p class="small muted" style="margin:10px 0 0">你有多確定？</p><div class="conf">'+[['low','😟','不太確定'],['mid','🙂','有點確定'],['high','😄','很確定']].map(([k,e,l])=>'<button data-c="'+k+'" class="'+(conf===k?'sel':'')+'"><span class="e">'+e+'</span>'+l+'</button>').join('')+'</div>';
    const helps=st.tries.length&&!st.solved?'<div class="opts">'+(st.hint2?'':'<button class="small ghost" id="bH2">幫我標出課文的句子</button>')+(st.tries.length>=1&&st.hint2?'<button class="small ghost" id="bShow">告訴我答案</button>':'')+'</div>':'';
    $('panel').innerHTML='<h3>🚩 第 '+(S.para+1)+' 關挑戰</h3><p style="font-size:18px;line-height:1.6;margin:.3em 0">'+ez(c.q)+'</p>'+opts+confRow+(fb||'')+helps+
      '<button id="bSubmit" style="width:100%;margin-top:6px" disabled>送出答案</button>';
    $('panel').querySelectorAll('.choice').forEach(b=>b.onclick=()=>{sel=+b.dataset.i;draw(fb)});
    $('panel').querySelectorAll('.conf button').forEach(b=>b.onclick=()=>{conf=b.dataset.c;draw(fb)});
    $('bSubmit').disabled=sel===null||(!st.tries.length&&!conf);
    $('bSubmit').onclick=()=>submit(sel,conf);
    if($('bH2'))$('bH2').onclick=()=>{st.hint2=true;ev('hint',{level:2});renderText({mark:{p:S.para,find:c.find}});scrollToPara(S.para);draw(say('think','我把課文裡相關的句子標成<b>黃色</b>了，回去讀讀看，再選一次。'))};
    if($('bShow'))$('bShow').onclick=()=>{st.shown=true;ev('hint',{level:3});finishCheck(false)};
  };
  const submit=async(i,cf)=>{
    if(!st.tries.length){st.conf=cf;}
    const ok=i===c.ans;st.tries.push(i);ev('answer',{choice:i,ok,try:st.tries.length,conf:st.conf});
    if(ok){st.solved=true;finishCheck(true);return}
    // 答錯：第 1 層提示（有 AI 就請 AI 依學生選的答案寫提示）
    st.hint1=true;draw(say('think','還差一點點！<span id="hintTxt">我想一下怎麼提示你…</span>'));
    const j=await callAI({task:'hint',lesson:L.title,question:c.q,options:c.opts,chosen:c.opts[i],answer:c.opts[c.ans],passage:L.paras[S.para].t,level:1,grade:L.level},CONFIG.ai.hintTimeoutMs);
    const aiHint=j&&j.hint?String(j.hint).trim():'';
    const missing=S.zy&&aiHint?zyMissing(aiHint):[];
    const useAI=!!aiHint&&!missing.length;
    const hint=useAI?aiHint:c.hint;
    if(useAI)ev('hint',{level:1,by:'ai'});
    else ev('hint',{level:1,by:'preset',reason:missing.length?'zhuyin_missing_glyph':'ai_unavailable'});
    sel=null;draw(say('think','還差一點點！'+ez(hint)));
  };
  draw();
}
function finishCheck(ok){
  const c=L.check[S.para],st=S.cp[S.para];st.firstOk=st.tries.length===1&&ok;
  let msg;
  if(st.firstOk){S.stars++;msg='答對了！⭐ '+ez(c.why)}
  else if(ok&&(st.hint2||st.hint1)){S.strat++;msg='答對了！✨ 你'+(st.hint2?'回到課文找到句子':'想了提示')+'，再試一次就答對了，這是很好的方法。'+ez(c.why)}
  else if(ok){msg='答對了！'+ez(c.why)}
  else{msg='答案是「'+ez(c.opts[c.ans])+'」。'+ez(c.why)}
  ev('check_done',{ok,firstOk:st.firstOk});renderPath();
  // 收集重點卡：學生點出這段最重要的一句
  S.stage='key';$('text').classList.add('pick');renderText({mark:ok?null:{p:S.para,find:c.find}});
  $('panel').innerHTML='<h3>'+(ok?'過關！':'沒關係，我們一起看')+'</h3>'+say(ok?'happy':'idle',msg)+
    '<div class="fb info pop">📇 <b>收集重點卡：</b>在左邊這一段裡，<b>點一下你覺得最重要的那一句話</b>。</div>';
  $('text').querySelectorAll('.para.cur .sent').forEach(sp=>sp.onclick=()=>pickKey(+sp.dataset.k));
  publish(true)}
function pickKey(k){
  const P=L.paras[S.para],sents=splitSent(P.t),mk=sents.findIndex(s=>norm(s).includes(norm(P.key))||overlap(P.key,s)>=.6);
  const hit=k===mk||overlap(P.key,sents[k])>=.6;const st=S.cp[S.para];st.keyPick=sents[k];st.keyHit=hit;ev('key',{k,hit});
  $('text').classList.remove('pick');renderText({chosen:{p:S.para,k},model:hit?null:{p:S.para,k:mk}});
  const last=S.para===S.nParas-1;
  $('panel').innerHTML='<h3>📇 重點卡 '+(S.para+1)+'</h3>'+say(hit?'happy':'idle',hit?'你找到的就是這段的重點！':'你選的句子也有用。阿讀覺得這段最重要的是<b>綠框</b>那一句，你比較看看。')+
    '<div class="kcard pop"><b>第 '+(S.para+1)+' 段：</b>'+ez(hit?sents[k]:P.key)+'</div>'+
    '<button id="bNext" style="width:100%;margin-top:12px">'+(last?'前往總挑戰 🏁':'前往第 '+(S.para+2)+' 段 →')+'</button>';
  $('bNext').onclick=()=>{if(last){S.para=S.nParas-1;showBoss()}else{S.para++;showRead()}};
  publish(true)}

/* ---------- 總挑戰：讀完整篇，用自己的話回答需要統整的題目 ---------- */
function showBoss(){
  S.stage='boss';renderPath();renderText();window.scrollTo({top:0,behavior:'smooth'});
  const q=L.boss[S.boss_i],st=S.boss[S.boss_i];ev('boss_open',{i:S.boss_i});
  let conf=st.conf;
  const draw=(fb,mark)=>{
    if(mark)renderText({mark});
    $('panel').innerHTML='<h3>🏁 總挑戰 '+(S.boss_i+1)+' / '+S.nBoss+'</h3><p class="small muted" style="margin:0">'+ez(q.proc)+'｜要把好幾段連起來想</p><p style="font-size:18px;line-height:1.6">'+ez(q.q)+'</p>'+
     '<textarea id="ta" placeholder="用自己的話寫">'+esc(st.lastText||'')+'</textarea>'+
     (st.tries.length?'':'<p class="small muted" style="margin:10px 0 0">你有多確定？</p><div class="conf">'+[['low','😟','不太確定'],['mid','🙂','有點確定'],['high','😄','很確定']].map(([k,e,l])=>'<button data-c="'+k+'" class="'+(conf===k?'sel':'')+'"><span class="e">'+e+'</span>'+l+'</button>').join('')+'</div>')+
     (fb||'')+'<button id="bB" style="width:100%;margin-top:8px">送出答案</button>';
    $('panel').querySelectorAll('.conf button').forEach(b=>b.onclick=()=>{conf=b.dataset.c;st.lastText=$('ta').value;draw(fb)});
    $('bB').onclick=async()=>{
      const text=$('ta').value;st.lastText=text;if(!text.trim())return;if(!st.tries.length&&!conf){$('bB').textContent='先選你有多確定';return}
      if(!st.tries.length)st.conf=conf;$('bB').disabled=true;$('bB').textContent='阿讀正在看你的答案…';
      const g=await gradeOpen(L,q,text);st.tries.push({text,correct:g.correct,by:g.by,reason:g.reason||null,model:g.model||null,ms:g.ms||null,matchCorrect:g.matchCorrect,review:g.review||g.needsReview||false});
      ev('boss_answer',{i:S.boss_i,ok:g.correct,by:g.by,try:st.tries.length,conf:st.conf});
      if(g.correct){st.solved=true;st.firstOk=st.tries.length===1;if(st.firstOk)S.stars++;else S.strat++;bossDone(true);return}
      st.hints++;ev('hint',{level:st.hints,boss:S.boss_i});
      if(st.hints===1)draw(say('think',ez(q.hints[0])));
      else if(st.hints===2)draw(say('think',ez(q.hints[1])+'　我把相關的句子標成黃色了。'),{p:q.hints[2].para,find:q.hints[2].find});
      else bossDone(false)};
  };
  draw();
}
function bossDone(ok){
  const q=L.boss[S.boss_i],st=S.boss[S.boss_i];renderPath();
  $('panel').innerHTML='<h3>'+(ok?'總挑戰 '+(S.boss_i+1)+' 過關！':'一起看看答案')+'</h3>'+say(ok?'cheer':'idle',(ok?(st.firstOk?'⭐ 一次就答對！':'✨ 你看了提示再想一次，答對了！'):'')+'參考說法：'+ez(q.hints[4]))+
    '<button id="bN" style="width:100%">'+(S.boss_i<S.nBoss-1?'下一題 →':'看我的闖關成果 🎉')+'</button>';
  $('bN').onclick=()=>{if(S.boss_i<S.nBoss-1){S.boss_i++;showBoss()}else showEnd()};publish(true)}

/* ---------- 結束 ---------- */
function calib(){const all=[...S.cp.map(c=>({conf:c.conf,ok:c.firstOk})),...S.boss.map(b=>({conf:b.conf,ok:b.firstOk}))].filter(x=>x.conf);
  const hi=all.filter(x=>x.conf==='high'),lo=all.filter(x=>x.conf==='low');
  return{n:all.length,hi:hi.length,hiOk:hi.filter(x=>x.ok).length,lo:lo.length,loOk:lo.filter(x=>x.ok).length}}
function showEnd(){
  S.stage='end';S.done=true;S.endedAt=new Date().toISOString();ev('end');publish(true);clearInterval(tick);renderPath();
  $('sPlay').classList.add('hidden');const c=calib(),total=S.nParas+S.nBoss;
  let cal='';
  if(c.hi)cal+='<li>你說「很確定」的 '+c.hi+' 題，第一次就答對 '+c.hiOk+' 題。'+(c.hiOk<c.hi?'很確定的時候，也可以再回課文確認一下。':'你對自己的判斷很準！')+'</li>';
  if(c.lo)cal+='<li>你說「不太確定」的 '+c.lo+' 題，其實答對了 '+c.loOk+' 題。'+(c.loOk?'你懂的比你以為的多，想想你是用什麼線索答對的。':'')+'</li>';
  const cards=S.cp.map((st,i)=>'<div class="kcard'+(st.keyHit?'':' model')+'"><b>第 '+(i+1)+' 段：</b>'+ez(st.keyHit?st.keyPick:L.paras[i].key)+(st.keyHit?'':' <span class="small muted">（阿讀示範）</span>')+'</div>').join('');
  $('sEnd').innerHTML='<div class="card" style="max-width:980px;margin:20px auto"><div class="bubble" style="grid-template-columns:130px 1fr">'+'<div class="bounce">'+mascot('cheer',130)+'</div><div><h2 style="margin:0">闖關完成！</h2><p class="stars" style="font-size:26px;margin:.3em 0">⭐ '+S.stars+'　✨ '+S.strat+'</p><p class="small muted">⭐ 第一次就答對　✨ 看了提示或回課文後答對（會找方法，也很厲害）</p></div></div>'+
    '<div class="endgrid"><div><h3>📇 我的重點卡（這篇文章的大綱）</h3><div class="cards">'+cards+'</div></div>'+
    '<div><h3>🔍 我的判斷準不準？</h3><ul style="line-height:1.8">'+(cal||'<li>這次沒有選信心的題目。</li>')+'</ul>'+
    '<h3>🧭 下次可以試試</h3><ul style="line-height:1.8">'+(S.cp.some(x=>x.hint2)?'<li>答錯時，你會回課文找句子，下次讀的時候也可以先停下來想一想。</li>':'<li>遇到不確定的題目，可以回到課文找證據。</li>')+'<li>每讀完一段，想一想：這段最重要的是哪一句？</li></ul>'+
    '<div class="opts"><button id="bAgain">再讀一次</button><button class="ghost" id="bDl">下載資料（研究用）</button><button class="ghost" id="bCp">複製資料</button></div><p class="note" id="cpMsg"></p></div></div></div>';
  $('sEnd').classList.remove('hidden');
  $('bAgain').onclick=()=>location.reload();
  $('bDl').onclick=()=>{const blob=new Blob([JSON.stringify(snapshot(),null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='readplus_v9_'+S.cls+'_'+S.sid+'_'+S.lesson+'.json';a.click()};
  $('bCp').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(snapshot()));$('cpMsg').textContent='已複製，可以貼到文件或表單裡。'}catch(e){$('cpMsg').textContent='這個瀏覽器不允許複製，請改用下載。'}}}

/* 注音開關：只改字型，不改資料；切換時記一筆事件，老師重播會跟著切換 */
function applyZy(){if(!S)return;$('student').classList.toggle('zy',S.zy);const b=$('hudZy');b.classList.remove('hidden');b.textContent='ㄅ 注音：'+(S.zy?'開':'關')}
$('hudZy').onclick=()=>{if(!S)return;S.zy=!S.zy;ev('zy',{on:S.zy});applyZy()};
$('inLesson').onchange=()=>{$('inZy').checked=$('inLesson').value==='elem'};
/* 介面上的提示句也自動標上正確讀音（只改畫面文字；不碰學生作答框） */
function zyWalk(n){if(n.nodeType===3){if(/[\u4e00-\u9fff]/.test(n.nodeValue)){const v=zs(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v}return}
  if(n.nodeType!==1||n.tagName==='TEXTAREA'||(n.classList&&n.classList.contains('para'))||n.tagName==='SCRIPT'||n.tagName==='STYLE')return;for(const c of n.childNodes)zyWalk(c)}
if(window.MutationObserver)new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)zyWalk(n)}).observe($('student'),{childList:true,subtree:true});
