'use strict'
const asset=path=>'/hub/islands'+path
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const icon=k=>icons[k]||'', safe=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const catalog=JSON.parse($('#share-catalog').textContent)
const data=[
 ['TOEFU','英文單字練習','英語學習者','從英文串文練習單字，搭配每日複習。','答題、收藏單字與學習天數','#fff5d4','單字 多益 英檢 英語'],
 ['資優？績優！','探索資優迷思','教師、家長與學生','沿著不同的教養選擇，看見孩子面對的期待。','情境選擇、作答時間與結局','#f5eeff','PR97 資優教育'],
 ['他們坐在哪裡？','認識融合教育','師生共讀','走過臺灣特教的四個年代，從分開上學到坐在一起。','翻頁、作答及與小燈的對話','#e5f2ff','特教 歷史 故事 特殊教育'],
 ['注音碰！2','注音組詞遊戲','親子與同學','用兩個注音組成一個詞。多人模式的紀錄歸目前操作的帳號。','答案、提示、玩家暱稱與分數','#fff1df','國語 文字派對'],
 ['READ+ 閱讀闖關','閱讀理解練習','閱讀學習者','找出文中線索，練習推論，再檢查自己的理解。','答題、提示、信心與閱讀歷程','#ddf8f5','理解 閱讀 練習'],
 ['KJ 島嶼','小組討論與分類','主持人與組員','將想法歸類成小島。加入課堂需要老師提供的活動代碼。','暱稱、想法與共同成果，依階段及角色分享','#e0f5fc','分組 腦力激盪 合作'],
 ['QuickDo','待辦與工作記錄','個人工作者','整理今天的待辦。這是私人工作區，不會在學習牆顯示筆記。','待辦、目標、心情與私人筆記','#e8f4df','手帳 工作紀錄 筆記 生產力'],
 ['即時字幕','字幕聽打與校正','聽打者與授課者','語音辨識需要本機服務。只有主動送出文字才會同步，不上傳音檔。','手動送出的文字、時間與校正狀態','#ffebf2','語音 編輯器 無障礙']
]
const T=catalog.slice(1).map((t,i)=>{const [title,desc,who,about,record,tint,aliases]=data[i];return {...t,i,title,desc,who,about,record,tint,aliases}})
const categories={all:'全部',learn:'學習遊戲',class:'課堂合作',work:'效率工具'}
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem('toefu.islands.1:'+key))??def}catch{return def}}
function write(key,val){
 try{localStorage.setItem('toefu.islands.1:'+key,JSON.stringify(val));return true}
 catch{tell('瀏覽器無法儲存偏好，重新整理後會重設。');return false}
}
const fresh=()=>({fav:[],recent:[],saved:[],pin:null})
let person=fresh(), page='',cat='all',term='',hero=4,toastTimer,owner='',identity={},generation=0
let activity=[],reportState='',inFlight=null
function loadPerson(){
 const p=read('prefs:'+owner,{})
 const list=(v,n)=>[...new Set(Array.isArray(v)?v.filter(i=>Number.isInteger(i)&&i>=0&&i<n):[])]
 return {fav:list(p.fav,8),recent:identity.consented?list(p.recent,8):[],saved:list(p.saved,3),pin:Number.isInteger(p.pin)&&T[p.pin]?p.pin:null}
}
function save(){
 if(!owner){tell('請等候帳號載入後再儲存。');return}
 const key='prefs:'+owner
 const recent=identity.consented?person.recent:read(key,{}).recent
 write(key,{...person,recent})
 if(prefSession?.on)void syncPrefs(prefSession)
}
function refreshAccount(s){
 const next=s.user?'user:'+s.user.uid:s.ready&&s.status!=='error'?'visitor':''
 const change=owner!==next||identity.consented!==s.consented
 const statusChange=change||identity.status!==s.status||identity.user?.name!==s.user?.name
 identity=s
 if(change){
  generation++;inFlight?.abort();inFlight=null;activity=[];reportState=''
  owner=next;person=owner?loadPerson():fresh()
  initPrefs()
  hero=person.pin??person.recent[0]??4
  term='';cat='all'
  go(routed(),true)
 }else if(statusChange)nav()
 $('#account').hidden=page!=='profile'&&!(s.status==='error'||s.status==='checking')
}
function launch(i){
 const t=T[i],target=HubEntry.resolveTool(t.id,catalog),s=HubAccount.getState()
 if(!target)return tell('找不到這個工具，請重新整理。')
 if(s.user&&s.consented&&owner==='user:'+s.user.uid){
  try{HubAccount.enqueue('hub','open',crypto.randomUUID(),{tool:t.id})}
  catch(e){return tell('無法保留開啟紀錄，請先至我的帳號處理同步。')}
  person.recent=[i,...person.recent.filter(k=>k!==i)];save()
  location.assign(i===0?'/index.html':new URL(target.destination).pathname)
 }else location.assign('login.html?tool='+t.id)
}
function localLabel(){return prefSession?.on?'依目前帳號同步。可至個人空間確認同步狀態。':identity.user?'只保存在此瀏覽器的目前帳號。':'只保存在此瀏覽器，登入後會切換至個人收藏。'}
const avatar=i=>'<span aria-hidden="true" class="avatar a'+i+'" style="--x:'+(i%4*100/3)+'%;--y:'+(i<4?0:100)+'%;--t:'+T[i].tint+'"></span>'
const brand=()=>'<button data-act="go:hub" class="brand" aria-label="toEfu 工具箱">'+avatar(0)+'toEfu</button>'
const btn=(a,txt,key='',cl='')=>'<button class="'+cl+'" data-act="'+a+'">'+icon(key)+txt+'</button>'
const ib=(a,label,key,cl='',extra='')=>'<button data-act="'+a+'" aria-label="'+label+'" title="'+label+'" class="ib '+cl+'" '+extra+'>'+icon(key)+'</button>'
const links=[['hub','工具箱','layout-grid'],['journey','學習足跡','chart-no-axes-column'],['recent','最近使用','clock'],['favorites','我的收藏','bookmark'],['shorts','精選短片','clapperboard'],['privacy','隱私設定','shield-check'],['profile','我的帳號','user-round']]
function tell(txt){clearTimeout(toastTimer);$('#notice').textContent=txt;toastTimer=setTimeout(()=>$('#notice').textContent='',3200)}
function modal(title,body,cl=''){
 if(!$('#cinema').open){$('#float video')?.pause();$('#float').hidden=true}const p=$('#pop');p.className=cl;p.innerHTML='<header class="line"><h2 id="popTitle">'+title+'</h2>'+ib('close','關閉','x')+'</header>'+body
 if(!p.open)p.showModal();p.scrollTop=0;p.querySelector('button').focus()
}
function nav(){
 const name=identity.user?safe((identity.user.name||"學習者").slice(0,20)):identity.status==='preview'?'本機預覽':'Google 登入'
 const tabs=(ids)=>links.filter(a=>ids.includes(a[0])).map(([k,l,x])=>'<button data-act="go:'+k+'" '+(page===k?'aria-current="page"':'')+'>'+icon(x)+'<span>'+l+'</span></button>').join('')
 $('#shell').innerHTML='<aside id="rail">'+brand()+'<nav aria-label="主選單">'+tabs(['hub','journey','recent','favorites','shorts'])+'<hr>'+tabs(['privacy'])+'</nav><div class="railfoot">'+btn('account',avatar(0)+'<span>'+name+'<small>我的帳號</small></span>'+icon('chevron-down'),'','account')+'</div></aside><header class="top">'+brand()+btn('account',name+' '+icon('chevron-down'))+'</header><nav id="bottom" aria-label="手機選單">'+tabs(['hub','journey','favorites','shorts','profile'])+'</nav>'
}
// Request only the three visible event fields. Never fetch answers, drafts or messages.
const learning=new Set(['pr97','readplus','where-they-sit','zhuyin'])
const actions={start:'開始',result:'完成',choice:'作答',hint:'使用提示',page:'翻頁'}
function summarize(records){
 const out=[]
 for(const row of records){
  const f=row.document?.fields,id=f?.tool?.stringValue,k=f?.kind?.stringValue
  const time=Date.parse(f?.receivedAt?.timestampValue)
  if(!learning.has(id)||!Object.hasOwn(actions,k)||!Number.isFinite(time))continue
  out.push({i:T.find(t=>t.id===id).i,k,time})
 }
 return out
}
async function fetchHistory(){
 if(!identity.consented||!identity.user||inFlight)return
 const uid=identity.user.uid,g=generation,controller=new AbortController()
 inFlight=controller;reportState='loading'
 const timer=setTimeout(()=>controller.abort(),12000)
 try{
  const headers=await HubAccount.requestHeaders()
  if(g!==generation)return
  const project=window.FIREBASE_CONFIG.projectId
  if(!/^[a-z][a-z0-9-]+$/.test(project)||!/^\w[\w-]*$/.test(uid))throw Error()
  const response=await fetch('https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/hubUsers/'+uid+':runQuery',{
   method:'POST',headers:{...headers,'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal,
   body:JSON.stringify({structuredQuery:{from:[{collectionId:'events'}],select:{fields:['tool','kind','receivedAt'].map(fieldPath=>({fieldPath}))},orderBy:[{field:{fieldPath:'receivedAt'},direction:'DESCENDING'}],limit:200}})
  })
  if(!response.ok)throw Error()
  const records=await response.json()
  if(!Array.isArray(records)||records.some(row=>row.error))throw Error()
  if(g!==generation||HubAccount.getState().user?.uid!==uid)return
  activity=summarize(records);reportState='ready'
 }catch{if(g===generation)reportState='error'}
 finally{
  clearTimeout(timer)
  if(g===generation){inFlight=null;if(['profile','journey'].includes(page))historyPanel()}
 }
}
function historyPanel(){
 const el=$('#historyPanel');if(!el)return
 if(!identity.consented){el.innerHTML='<p>登入並同意紀錄後，才能查看自己的學習足跡。</p>'+(page==='profile'?'':btn('go:profile','前往我的帳號','','primary'));return}
 if(!reportState)void fetchHistory()
 if(reportState==='loading'){el.textContent='正在讀取學習足跡…';return}
 if(reportState==='error'){el.innerHTML='<p>暫時無法取得足跡。請檢查網路或稍後重試。</p>'+btn('refresh','重新讀取','','outline');return}
 const summary=page==='profile'
 const date=t=>new Date(t).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei',month:'numeric',day:'numeric'})
 const totals=T.map(t=>activity.filter(e=>e.i===t.i&&e.k==='result').length)
 const max=Math.max(1,...totals)
 el.innerHTML='<div class="line"><h2>學習足跡</h2>'+btn('refresh','重新整理','','text')+'</div>'+
 '<p>從最近 200 筆同步事件中，列出四個學習工具的開始、作答、提示、翻頁和完成紀錄。日期採臺灣時間。</p>'+
 (!activity.length?'<p>這段紀錄裡還沒有可顯示的學習活動。</p>':
 (!summary&&totals.some(Boolean)?'<h3>完成回合</h3>'+totals.map((v,i)=>v?'<div class="statrow"><b>'+T[i].title+'</b><meter aria-label="'+T[i].title+'完成回合" value="'+v+'" max="'+max+'"></meter><span>'+v+' 次</span></div>':'').join(''):'')+
 '<h3>近期活動</h3>'+activity.slice(0,summary?3:20).map(e=>'<div class="listline"><span>'+date(e.time)+'　'+T[e.i].title+'</span><b>'+actions[e.k]+'</b></div>').join(''))+
 (summary?btn('go:journey','查看學習足跡','chart-no-axes-column','outline'):'')
}
function personal(p){
 const favorites=p==='favorites',ids=favorites?person.fav:person.recent
 const prefix=p==='profile'?'<section id="prefsPanel" class="panel"></section><div class="actions">'+btn('go:privacy','隱私中心','shield-check','outline')+btn('go:favorites','我的收藏','bookmark','outline')+btn('go:recent','最近使用','clock','outline')+'</div><section id="historyPanel" aria-live="polite" class="panel"></section><h2>最近使用</h2>':''
 $('#view').innerHTML=prefix+'<p class="scope">'+(favorites?localLabel():'顯示登入並同意後開啟的工具。同步設定請見個人空間。')+'</p>'+
 (ids.length?rows(ids):'<div class="panel"><p>'+(favorites?'按下工具旁的書籤，或播放器中的愛心，就能在這裡找到它。':'目前沒有最近使用的工具。')+'</p>'+btn('go:hub','探索工具','layout-grid','outline')+'</div>')+
 (favorites&&person.saved.length?filmsSection(false,true):'')
 if(p==='profile'){historyPanel();syncStatus()}
}
function privacy(){
 $('#view').innerHTML='<section class="panel"><h2>帳號與同步</h2><p>'+(identity.consented?'已同意共用紀錄。請到帳號頁查看待同步狀態。':'目前未確認共用紀錄同意狀態。')+'</p>'+btn('go:profile','查看帳號','','outline')+' <a href="privacy.html">查看完整紀錄與保留說明</a></section>'+
 '<section id="prefsPanel" class="panel"></section><h2>這部裝置</h2><p>預設保存在此瀏覽器，依帳號分開。共用裝置請記得登出。短片練習不會上傳答案。</p><label class="line">自動顯示短片小窗<input id="auto" type="checkbox" '+(!read('off',false)?'checked':'')+'></label>'+
 '<h2>各工具的紀錄範圍</h2>'+T.map(t=>'<details><summary>'+t.title+'</summary><p>'+t.record+'。'+t.about+'</p></details>').join('')+
 '<h2>下載與刪除</h2><p>可以從帳號頁匯出待同步紀錄。整個帳號的資料下載、單一工具及跨工具資料刪除仍未開放自助操作。需要協助請聯絡網站管理者。</p>'
 syncStatus()
 $('#auto').onchange=e=>{if(write('off',!e.target.checked)){write('until',0);floatState='wait';tell('已更新小窗偏好')}else e.target.checked=!e.target.checked}
}
function progress(i){
 const n=activity.filter(e=>e.i===i&&e.k==='result').length
 return n?'近期完成 '+n+' 回合':T[i].desc
}
function drawHero(){
 const t=T[hero],p=person.pin===hero,recent=person.recent.includes(hero)
 $('#hero').style.backgroundColor=t.tint
 $('#hero').innerHTML='<div class="summary"><b class="eyebrow">'+(recent?'繼續使用':p?'已釘選':'探索工具')+'</b><h2>'+t.title+'</h2><button class="progressLink" data-act="detail:'+hero+'">'+progress(hero)+icon('chevron-right')+'</button></div><button class="scenery" data-act="detail:'+hero+'" aria-label="了解'+t.title+'">'+(hero===4?'<img src="'+asset('/assets/islands.webp')+'" alt="">':avatar(hero))+'</button><div class="begin">'+btn('launch:'+hero,recent?'再次開啟':'開始使用','','primary')+'<div class="heroctrl">'+ib('move:-1','上一個工具','chevron-left')+ib('pin',p?'取消釘選':'釘選背板','pin',p?'on':'','aria-pressed="'+p+'"')+ib('move:1','下一個工具','chevron-right')+'</div></div>'
 swipe($('#hero'),dx=>moveHero(dx),true)
}
function routed(){
 const hash=location.hash.slice(1)
 return links.some(l=>l[0]===hash)?hash:'hub'
}
function go(p,keep=false){
 if(!links.some(l=>l[0]===p))p='hub'
 if($('#pop').open)$('#pop').close()
 stopFilm()
 if(!keep){history.pushState({},'',p==='hub'?'/hub/':'/hub/#'+p);term='';cat='all'}
 page=p;nav()
 $('#account').hidden=p!=='profile'&&!['error','checking'].includes(identity.status)
 const main=$('#main')
 const h=({journey:'學習足跡',hub:'我的工具箱',profile:'個人學習空間',recent:'最近使用',favorites:'我的收藏',shorts:'精選短片',privacy:'隱私中心'})[p]
 document.title=h+' · toEfu'
 $('#pagehead').innerHTML='<h1>'+h+'</h1>'+(p==='hub'?'<label class="search">'+icon('search')+'<input aria-label="搜尋工具" type="search" placeholder="搜尋工具" value="'+safe(term)+'"></label>':'')
 const v=$('#view')
 if(p==='hub'){
 v.innerHTML='<section id="hero" aria-label="接續使用"></section><section id="tools" aria-label="工具清單"><div class="toolshead"><h2>全部工具</h2><div class="tabs" role="group" aria-label="工具分類">'+Object.entries(categories).map(([k,t])=>btn('cat:'+k,t)).join('')+'</div>'+btn('random','隨機探索','dice-5','random')+'</div><div id="result" role="status"></div><div id="grid"></div></section>'+filmsSection()
 $('.search input').oninput=e=>{term=e.target.value;drawTools()};drawHero();drawTools()
 }else if(p==='shorts')v.innerHTML=filmsSection(true)
 else if(p==='privacy')privacy()
 else if(p==='journey'){v.innerHTML='<section id="historyPanel" aria-live="polite"></section>';historyPanel()}
 else personal(p)
 window.scrollTo(0,0);if(!keep)main.focus({preventScroll:true});floatRoute()
 if(keep&&p==='hub'&&['#tools','#social','#account'].includes(location.hash)){
  if(location.hash==='#account')$('#account').hidden=false
  $(location.hash)?.scrollIntoView()
 }
}
window.addEventListener('popstate',()=>{if(location.hash!=='#main')go(routed(),true)})
function moveHero(n){hero=(hero+n+8)%8;drawHero();tell(T[hero].title+'，'+progress(hero))}
function rows(ids,withProgress=false){
 return '<div class="rows">'+ids.map(i=>{let t=T[i],f=person.fav.includes(i);return '<article>'+btn('detail:'+i,avatar(i)+'<span><strong>'+t.title+'</strong><span class="desc">'+(withProgress?progress(i):t.desc)+'</span></span>','','tool')+ib('fav:'+i,(f?'取消收藏':'收藏')+t.title,'bookmark',f?'on':'','aria-pressed="'+f+'"')+'</article>'}).join('')+'</div>'
}
function filtered(){return T.filter(d=>(cat==='all'||d.group===cat)).map(d=>T[d.i]).filter(t=>[t.name,t.title,t.desc,t.who,t.aliases,t.id,t.about].join(' ').toLowerCase().includes(term.trim().toLowerCase())).map(t=>t.i)}
function drawTools(){
 const ids=filtered();all('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.act==='cat:'+cat))
 $('#grid').innerHTML=ids.length?rows(ids):'<p>找不到符合的工具。試試「閱讀」或「資優」。</p>'+btn('clear','清除搜尋與分類','','outline')
 $('#result').textContent=(cat!=='all'||term)?'找到 '+ids.length+' 個工具':''
 $('#hero').hidden=!!term
}
function detail(i){
 const t=T[i],f=person.fav.includes(i)
 modal(t.title,'<div class="identity">'+avatar(i)+'<div><strong>'+t.desc+'</strong><p>'+categories[t.group]+' · '+t.who+'</p></div></div><p>'+t.about+'</p><p>正式入口需 Google 登入並確認紀錄說明。'+(i===0?'主站另有訪客模式。':'')+'</p><p class="muted">紀錄範圍包括'+t.record+'。</p><div class="actions">'+btn('launch:'+i,'開啟工具','','primary')+btn('share:'+t.id,'分享 QR','qr-code','outline')+btn('fav:'+i,f?'已收藏':'收藏','bookmark',f?'on':'')+btn('set:'+i,'放到背板','pin')+(i===0?'<a href="/index.html">訪客練習</a>':'')+'</div>')
}
function share(id){
 let t=catalog.find(a=>a.id===id)
 modal('分享連結與 QR','<label>分享目標<select id="shareSelect">'+catalog.map(a=>'<option value="'+a.id+'" '+(a.id===id?'selected':'')+'>'+a.name+'</option>').join('')+'</select></label><img class="qr" alt="'+t.name+' 公開網址 QR" src="'+'qr/'+id+'.svg'+'"><p>此連結會前往正式網站。'+(id==='kj'?'加入課堂另需活動代碼。':'不包含個人紀錄。')+'</p><input readonly id="url" aria-label="公開網址" value="'+t.url+'"><div class="actions">'+btn('copy','複製連結','copy','primary')+'<a class="outline" download href="'+'qr/'+id+'.svg'+'">下載 QR</a></div><div role="status" id="msg"></div>')
 $('#shareSelect').onchange=e=>{share(e.target.value);$('#shareSelect').focus()}
}
function swipe(el,fn,horizontal=false){
 let a=null;el.ontouchstart=e=>{a=e.touches[0]};el.ontouchend=e=>{if(!a)return;let b=e.changedTouches[0],dx=a.clientX-b.clientX,dy=a.clientY-b.clientY
 if(horizontal)[dx,dy]=[dy,dx];if(Math.abs(dy)>55&&Math.abs(dy)>Math.abs(dx)*1.3)fn(Math.sign(dy));a=null}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return
 let [a,v]=b.dataset.act.split(':'),i=Number(v)
 switch(a){
 case 'go':go(v);break
 case 'home':if(page==='hub'){$('#pop').close();drawHero()}else go('hub');break
 case 'close':$('#pop').close();break
 case 'account':go('profile');break
 case 'refresh':void fetchHistory();historyPanel();break
 case 'launch':launch(i);break
 case 'move':moveHero(i);$('[data-act="move:'+v+'"]').focus({preventScroll:true});break
 case 'pin':person.pin=person.pin===hero?null:hero;save();drawHero();$('[data-act=pin]').focus();tell(person.pin===null?'已取消釘選':'已釘選 '+T[hero].title);break
 case 'set':hero=i;person.pin=i;save();if(page!=='hub')go('hub');else{$('#pop').close();term='';$('.search input').value='';drawTools();drawHero();window.scrollTo(0,0)}break
 case 'cat':cat=v;drawTools();break
 case 'clear':term='';cat='all';$('.search input').value='';drawTools();$('.search input').focus();break
 case 'detail':detail(i);break
 case 'random':{let ids=filtered();if(!ids.length){tell('請先清除篩選條件');break}detail(ids[Math.floor(Math.random()*ids.length)]);break}
 case 'fav':{let ids=person.fav,pos=ids.indexOf(i);if(pos<0)ids.push(i);else ids.splice(pos,1);save()
 if(page==='hub')drawTools();else personal(page)
 if($('#pop').open){detail(i);$('#pop [data-act^=fav]').focus()}else ($('[data-act="fav:'+i+'"]')||$('#main')).focus({preventScroll:true})
 tell(pos<0?'已加入收藏':'已取消收藏');break}
 case 'share':share(v);break
 case 'copy':try{await navigator.clipboard.writeText($('#url').value);$('#msg').textContent='已複製連結'}catch{$('#url').select();$('#msg').textContent='請複製已選取的網址'}break
 default:filmAction(a,v,b)
 }
})
$('#pop').addEventListener('close',()=>{if(['profile','recent','favorites'].includes(page))personal(page);if(page==='hub'||page==='shorts')floatRoute();})
window.addEventListener('pagehide',e=>{if(e.persisted)document.body.hidden=true})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.addEventListener('DOMContentLoaded',()=>{
 go(routed(),true)
 HubAccount.subscribe(refreshAccount)
})

// Only a user gesture on this device opts into preference sync.
let prefSession=null
function syncStatus(){
 const pane=$('#prefsPanel');if(!pane)return
 const s=prefSession
 pane.innerHTML='<h2>跨裝置同步</h2><p>此功能分階段開放。自願開啟後，會合併這個帳號的收藏工具、短片收藏、釘選及最近開啟的工具。首次同步請在每台裝置各開啟一次。停用只停止本機同步，不刪除雲端資料。</p>'
 if(!s){pane.insertAdjacentHTML('beforeend','<p>請先登入並確認紀錄說明。</p>');return}
 const label=s.busy?'正在同步…':s.error?s.error:s.on?'已在這台裝置開啟同步。':'目前只保存在此瀏覽器。'
 pane.insertAdjacentHTML('beforeend','<p role="status">'+label+'</p><div class="actions">'+
 '<button class="primary" id="exchangePrefs" '+(s.busy?'disabled':'')+'>'+(s.on?'立即同步':'同意並開啟同步')+'</button>'+
 (s.on?'<button class="outline" id="stopPrefs" '+(s.busy?'disabled':'')+'>停止此裝置同步</button>':'')+'</div>')
 $('#exchangePrefs').onclick=()=>syncPrefs(s,true)
 if($('#stopPrefs'))$('#stopPrefs').onclick=()=>{
  if(write(s.key,{on:false,base:s.base})){s.on=false;s.error='';syncStatus()}
 }
}
function initPrefs(){
 prefSession=null
 if(!identity.consented||!identity.user||!window.HubPrefs)return
 const uid=identity.user.uid,key='cloud:'+owner,prior=read(key,{})
 const s=prefSession={key,uid,on:prior.on===true,base:prior.base||null,error:'',busy:false}
 if(s.on)void syncPrefs(s)
}
async function syncPrefs(s,manual=false){
 if(!s||prefSession!==s||(!manual&&!s.on))return
 if(s.busy){s.dirty=true;return}
 const valid=()=>s===prefSession&&HubAccount.getState().user?.uid===s.uid&&HubAccount.getState().consented
 if(!valid())return
 s.busy=true;s.error='';syncStatus()
 const local=HubPrefs.clean(person)
 try{
  const out=await HubPrefs.exchange({db:firebase.firestore(),uid:s.uid,base:s.base,local,valid,stamp:()=>firebase.firestore.FieldValue.serverTimestamp()})
  if(!valid())return
  const changes=JSON.stringify(local)!==JSON.stringify(HubPrefs.clean(person))
  person=changes?HubPrefs.merge(local,person,out):out
  s.base=out;s.on=true
  if(!write('prefs:'+owner,person)||!write(s.key,{on:true,base:out}))s.error='本機偏好無法儲存，請檢查瀏覽器空間。'
  if(page==='favorites'&&!$('#pop').open)personal(page)
  if(page==='hub'&&!$('#pop').open){hero=person.pin??person.recent[0]??hero;drawHero();drawTools()}
  if(manual&&!s.error)tell('已完成同步')
 }catch(error){
  if(valid())s.error=error?.code==='permission-denied'?'此帳號尚未開放同步，偏好仍保留在本機。':'未能完成同步。請保留此裝置的資料，連線後再試。'
 }finally{
  s.busy=false
  if(valid()){syncStatus();if(s.dirty&&!s.error){s.dirty=false;void syncPrefs(s)}}
 }
}
window.addEventListener('online',()=>void syncPrefs(prefSession))
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void syncPrefs(prefSession)})
