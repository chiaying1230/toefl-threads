'use strict'
const asset=path=>typeof imageData==='undefined'?path:imageData[path]
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const icon=k=>icons[k]||'', safe=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const data=[
 ['TOEFU','英文單字練習','英語學習者','從英文串文練習單字，搭配每日複習。','答題、收藏單字與學習天數','今日已複習',12,20,'個','#fff5d4','單字 多益 英檢 英語'],
 ['資優？績優！','探索資優迷思','教師、家長與學生','沿著不同的教養選擇，看見孩子面對的期待。','情境選擇、作答時間與結局','已探索',2,5,'個情境','#f5eeff','PR97 資優教育'],
 ['他們坐在哪裡？','認識融合教育','師生共讀','走過臺灣特教的四個年代，從分開上學到坐在一起。','翻頁、作答及與小燈的對話','已讀完',3,4,'個年代','#e5f2ff','特教 歷史 故事 特殊教育'],
 ['注音碰！2','注音組詞遊戲','親子與同學','用兩個注音組成一個詞。多人模式的紀錄歸目前操作的帳號。','答案、提示、玩家暱稱與分數','本局已完成',4,10,'題','#fff1df','國語 文字派對'],
 ['READ+ 閱讀闖關','閱讀理解練習','閱讀學習者','找出文中線索，練習推論，再檢查自己的理解。','答題、提示、信心與閱讀歷程','已完成',3,5,'關','#ddf8f5','理解 閱讀 練習'],
 ['KJ 島嶼','小組討論與分類','主持人與組員','將想法歸類成小島。加入課堂需要老師提供的活動代碼。','暱稱、想法與共同成果，依階段及角色分享','目前階段',2,4,'','#e0f5fc','分組 腦力激盪 合作'],
 ['QuickDo','待辦與工作記錄','個人工作者','整理今天的待辦。這是私人工作區，不會在學習牆顯示筆記。','待辦、目標、心情與私人筆記','今日已完成',4,7,'項','#e8f4df','手帳 工作紀錄 筆記 生產力'],
 ['即時字幕','字幕聽打與校正','聽打者與授課者','語音辨識需要本機服務。只有主動送出文字才會同步，不上傳音檔。','手動送出的文字、時間與校正狀態','尚未連接本機服務',0,0,'','#ffebf2','語音 編輯器 無障礙']
]
const T=catalog.slice(1).map((t,i)=>{const [title,desc,who,about,record,label,start,total,unit,tint,aliases]=data[i];return {...t,i,title,desc,who,about,record,label,start,total,unit,tint,aliases}})
const byID=i=>T[Number(i)], categories={all:'全部',learn:'學習遊戲',class:'課堂合作',work:'效率工具'}
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('te-demo-v2-'+k))??f}catch{return f}}
const write=(k,v)=>{try{localStorage.setItem('te-demo-v2-'+k,JSON.stringify(v))}catch{}}
const seed=n=>({fav:n?[3]:[4,0],recent:n?[3,1]:[4,0,2,5],pin:null,progress:T.map(t=>n?0:t.start),saved:[],checks:[[],[],[]],consent:false})
let user=0, person=seed(user), page='',cat='all',term='',hero=4, toastTimer, currentTool=null
const names=['晴晴','阿澄']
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
 const tabs=(ids)=>links.filter(a=>ids.includes(a[0])).map(([k,l,x])=>'<button data-act="go:'+k+'" '+(page===k?'aria-current="page"':'')+'>'+icon(x)+'<span>'+l+'</span></button>').join('')
 $('#shell').innerHTML='<aside id="rail">'+brand()+'<nav aria-label="主選單">'+tabs(['hub','journey','recent','favorites','shorts'])+'<hr>'+tabs(['privacy'])+'</nav><div class="railfoot">'+btn('account',avatar(0)+'<span>示範帳號<small>'+names[user]+' · 虛構資料</small></span>'+icon('chevron-down'),'','account')+'</div></aside><header class="top">'+brand()+btn('account','示範帳號 '+icon('chevron-down'))+'</header><nav id="bottom" aria-label="手機選單">'+tabs(['hub','journey','favorites','shorts','profile'])+'</nav>'
}
function routed(){let p=location.pathname.split('/').filter(Boolean)[0]||'hub';return p==='admin'&&location.pathname.includes('research')?'research':p}
function go(p,keep=false){
 if($('#pop').open)$('#pop').close();currentTool=null
 stopFilm()
 if(!keep){history.pushState({},'',p==='research'?'/admin/research/':'/'+p+'/');term='';cat='all'}
 page=p;nav();const main=$('#main')
 let h=({journey:'學習足跡',hub:'我的工具箱',profile:'個人學習空間',recent:'最近使用',favorites:'我的收藏',shorts:'精選短片',privacy:'隱私中心',admin:'管理工作台',research:'研究資料中心'})[p]
 if(!h){go('hub');return}
 document.title=h+' · toEfu 原片試用版'
 main.innerHTML='<header class="pagehead"><h1>'+h+'</h1>'+(p==='hub'?'<label class="search">'+icon('search')+'<input aria-label="搜尋工具" type="search" placeholder="搜尋工具" value="'+safe(term)+'"></label>':p==='journey'?'<button data-chart="analytics" class="text">'+icon('chart-no-axes-column')+'短片分析示範</button>':'<small class="demo">帳號與統計均為虛構</small>')+'</header><div id="view"></div><footer>toEfu　·　互動原型，所有帳號與進度均為虛構。'+btn('go:privacy','隱私設定')+btn('share:hub','分享工具箱','share-2')+'</footer>'
 const v=$('#view')
 if(p==='hub'){
 v.innerHTML='<section id="hero" aria-label="接續使用"></section><section id="tools" aria-label="工具清單"><div class="toolshead"><h2>全部工具</h2><div class="tabs" role="group" aria-label="工具分類">'+Object.entries(categories).map(([k,t])=>btn('cat:'+k,t)).join('')+'</div>'+btn('random','隨機探索','dice-5','random')+'</div><div id="result" role="status"></div><div id="grid"></div></section>'+filmsSection()
 $('.search input').oninput=e=>{term=e.target.value;drawTools()};drawHero();drawTools()
 }else if(p==='shorts')v.innerHTML=filmsSection(true)
 else if(p==='privacy')privacy()
 else if(p==='admin'||p==='research')reports(p)
 else if(p==='journey')journey();else personal(p)
 window.previewDB?.render();window.scrollTo(0,0);if(!keep)main.focus({preventScroll:true});floatRoute()
}
window.addEventListener('popstate',()=>go(routed(),true))
function progress(i){const t=T[i],n=person.progress[i];return i===5?['尚未加入活動','個人發想','想法分群','命名小島','分享成果'][n]:t.total?t.label+' '+n+' / '+t.total+' '+t.unit:t.label}
function meter(i){return T[i].total?'<progress aria-label="'+T[i].title+' 進度" value="'+person.progress[i]+'" max="'+T[i].total+'"></progress>':''}
function drawHero(){
 const t=T[hero],p=person.pin===hero
 $('#hero').style.backgroundColor=t.tint
 $('#hero').innerHTML='<div class="summary"><b class="eyebrow">'+(t.group==='learn'?'繼續學習':'接續使用')+'</b><h2>'+t.title+'</h2><button class="progressLink" data-act="detail:'+hero+'">'+progress(hero)+icon('chevron-right')+'</button>'+meter(hero)+'</div><button class="scenery" data-act="detail:'+hero+'" aria-label="查看'+t.title+'進度">'+(hero===4&&person.progress[4]===3?'<img src="'+asset('/assets/islands.webp')+'" alt="">':avatar(hero))+'</button><div class="begin">'+btn('try:'+hero,hero===4?'繼續闖關':'繼續使用','','primary')+'<div class="heroctrl">'+ib('move:-1','上一個工具','chevron-left')+ib('pin',p?'取消釘選':'釘選背板','pin',p?'on':'','aria-pressed="'+p+'"')+ib('move:1','下一個工具','chevron-right')+'</div></div><small>虛構資料</small>'
 swipe($('#hero'),dx=>moveHero(dx),true)
}
function moveHero(n){hero=(hero+n+8)%8;drawHero();tell(T[hero].title+'，'+progress(hero))}
function tag(i){
 const d=drafts.find(v=>v.i===i)
 return d&&d.status!=='既有'?' <small class="tag">'+d.status+' · 示範</small>':''
}
function rows(ids,withProgress=false){
 return '<div class="rows">'+ids.map(i=>{let t=T[i],f=person.fav.includes(i);return '<article>'+btn('detail:'+i,avatar(i)+'<span><strong>'+t.title+tag(i)+'</strong><span class="desc">'+(withProgress?progress(i):t.desc)+'</span></span>','','tool')+ib('fav:'+i,(f?'取消收藏':'收藏')+t.title,'bookmark',f?'on':'','aria-pressed="'+f+'"')+'</article>'}).join('')+'</div>'
}
function filtered(){return drafts.filter(d=>d.live&&(cat==='all'||d.group===cat)).map(d=>T[d.i]).filter(t=>true&&[t.name,t.title,t.desc,t.who,t.aliases,t.id,t.about].join(' ').toLowerCase().includes(term.trim().toLowerCase())).map(t=>t.i)}
function drawTools(){
 const ids=filtered();all('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.act==='cat:'+cat))
 $('#grid').innerHTML=ids.length?rows(ids):'<p>找不到符合的工具。試試「閱讀」或「資優」。</p>'+btn('clear','清除搜尋與分類','','outline')
 $('#result').textContent=(cat!=='all'||term)?'找到 '+ids.length+' 個工具':''
 $('#hero').hidden=!!term
}
function detail(i){
 const t=T[i],f=person.fav.includes(i)
 modal(t.title,'<div class="identity">'+avatar(i)+'<div><strong>'+t.desc+'</strong><p>'+categories[t.group]+' · '+t.who+'</p></div></div><p>'+t.about+'</p><div class="panel"><b>'+progress(i)+'</b>'+meter(i)+'<small>虛構進度 · '+(i<6?'遊戲與活動':'私人工作區')+'</small></div><p>正式入口需 Google 登入並確認紀錄說明。'+(i===0?'主站另有訪客模式。':'')+'</p><p class="muted">紀錄範圍包括'+t.record+'。</p><div class="actions">'+btn('try:'+i,'試用示範','','primary')+btn('share:'+t.id,'分享 QR','qr-code','outline')+btn('fav:'+i,f?'已收藏':'收藏','bookmark',f?'on':'')+btn('set:'+i,'放到背板','pin')+'</div>')
}
function share(id){
 let t=catalog.find(a=>a.id===id)
 modal('分享連結與 QR','<label>分享目標<select id="shareSelect">'+catalog.map(a=>'<option value="'+a.id+'" '+(a.id===id?'selected':'')+'>'+a.name+'</option>').join('')+'</select></label><img class="qr" alt="'+t.name+' 公開網址 QR" src="'+asset('/assets/qr-'+id+'.svg')+'"><p>此連結會前往正式網站。'+(id==='kj'?'加入課堂另需活動代碼。':'不包含個人紀錄。')+'</p><input readonly id="url" aria-label="公開網址" value="'+t.url+'"><div class="actions">'+btn('copy','複製連結','copy','primary')+'<a class="outline" download href="'+asset('/assets/qr-'+id+'.svg')+'">下載 QR</a></div><div role="status" id="msg"></div>')
 $('#shareSelect').onchange=e=>{share(e.target.value);$('#shareSelect').focus()}
}
const tasks=[
 ['「月光」是哪個英文單字？','moonlight','moonrise',0,'light 是光，rise 是升起。'],
 ['每位資優學生都擅長所有科目嗎？','一定是','不一定',1,'能力表現在不同領域可能不同。'],
 ['哪個做法讓大家都能參與討論？','提供口語與文字兩種方式','只接受搶答',0,'多種表達方式讓更多同學有機會發言。'],
 ['哪一個詞符合「ㄒ、ㄒ」？','學校','教室',0,'學校的兩個聲母都是 ㄒ。'],
 ['「她收起滴水的傘，把鞋放到門口。」外面可能怎麼了？','正在下雪','剛下過雨',1,'「滴水的傘」是推論的線索。']
]
function trial(i){
 currentTool=i;person.recent=[i,...person.recent.filter(a=>a!==i)];hero=person.pin??i
 const t=T[i],q=tasks[i]
 const demo=q?'<h3>'+q[0]+'</h3><div class="actions">'+btn('answer:0',q[1],'','outline')+btn('answer:1',q[2],'','outline')+'</div>':i===5?'<p>活動代碼 DEMO · 模擬組員視角</p>'+btn('advance','模擬下一階段','','outline'):i===6?'<p>僅示範待辦數量，不會載入私人筆記。</p>'+btn('advance','完成一項示範待辦','check','outline'):'<p>本機服務未連接。示範文字可在此校正，關閉後即捨棄。</p><label>練習字幕<textarea>今天我們要一起認識融合教玉。</textarea></label>'
 modal(t.title,'<div class="line">'+btn('home','回工具箱','layout-grid')+btn('account',names[user]+' · 示範','user-round')+'</div><div class="panel"><div class="identity">'+avatar(i)+'<div><b id="stat">'+progress(i)+'</b><small>此處為模擬進度，答題同步狀態另列</small></div></div>'+demo+'<p id="answer" role="status"></p><small id="db-note" role="status"></small></div><div class="actions">'+btn('go:privacy','隱私與紀錄','shield-check')+btn('share:'+t.id,'分享入口','share-2')+'</div><small>此為接入模板，僅提供單步操作。完整作品請由正式入口使用。</small>')
 if(page==='hub')drawHero()
}
function advance(){
 let i=currentTool,t=T[i];if(person.progress[i]<t.total)person.progress[i]++
 $('#stat').textContent=progress(i);$('#answer').textContent=(tasks[i]?.[4]||'')+' 示範進度已更新。'
 all('#pop [data-act^=answer],#pop [data-act=advance]').forEach(b=>b.disabled=true)
 if(page==='hub')drawHero()
}
function personal(p){
 const a=p==='profile',b=p==='favorites'
 $('#view').innerHTML=(a?'<div class="panel line"><div><h2>'+names[user]+'</h2>Google 示範帳號 · learner'+(user+1)+'@example.invalid<small>未連接 Google，資料庫試答與示範進度分開顯示。</small></div>'+btn('account','切換帳號','user-round','outline')+'</div><div class="actions">'+btn('go:privacy','隱私設定','shield-check')+btn('go:journey','學習足跡','chart-no-axes-column','primary')+btn('go:admin','查看管理示範','chart-no-axes-column')+'</div><h2>最近使用</h2>':'')+(b?'':rows(person.recent))+(a?'<h2>學習歷程</h2><p>僅列出學習作品的進度。</p>'+rows(person.recent.filter(i=>i<5),true)+'<h2>我的收藏</h2>':'')+(a||b?(person.fav.length?rows(person.fav):'<p>還沒有收藏。點工具旁的書籤就能加入。</p>')+filmsSection(true,true):'')+btn('home','回工具箱','layout-grid','outline')
}
function account(){
 modal('我的帳號','<p>'+names[user]+' · 虛構資料，未登入正式帳號</p><div class="stack">'+btn('go:profile','個人學習空間','user-round')+btn('go:journey','學習足跡','chart-no-axes-column')+btn('go:recent','最近使用','clock')+btn('go:privacy','隱私與短片設定','shield-check')+btn('switch','切換至示範帳號「'+names[1-user]+'」','user-round')+btn('go:admin','管理介面示範','chart-no-axes-column')+'</div><small>切換後分開顯示兩人的示範進度與收藏。管理示範不授予權限。</small>')
}
function privacy(){
 $('#view').innerHTML='<p>此原型不連接正式資料庫。下列為正式工具的紀錄類別及模擬設定。</p><div class="panel"><h2>這部裝置</h2><label class="line">自動顯示短片小窗<input id="auto" type="checkbox" '+(!read('off',false)?'checked':'')+'></label><small>關閉後仍能手動觀看。只在這部裝置記住偏好。</small><label class="line">正式服務同意流程示意（不影響本機試答）<input id="consent" type="checkbox" '+(person.consent?'checked':'')+'></label><small id="con">'+(person.consent?'已模擬同意，沒有上傳':'尚未模擬同意')+' · 不影響正式帳號</small></div><h2>各工具的資料與同步</h2>'+T.map(t=>'<details><summary>'+t.title+' · 未同步</summary><p>'+t.record+'。'+t.about+'</p><button disabled>刪除單一作品資料 · 未開放</button></details>').join('')+'<h2>下載與刪除</h2><p>跨資料庫功能尚未通過驗收。全部操作停用，未建立任何工作。</p>'+[['下載個人資料','仍需核對跨作品與課堂共享資料的範圍。'],['清除這部裝置的紀錄','未同步的本機內容可能永久遺失，雲端資料不受影響。'],['刪除共用帳號','影響所有作品及登入身分，完成後無法復原。共享內容與備份需另外審查。']].map(([t,d])=>'<div class="listline"><div><b>'+t+'</b><p>'+d+'</p></div><button disabled>尚未開放</button></div>').join('')+'<details><summary>檢視刪除進度與失敗範例（虛構）</summary><p>單一作品只影響所選作品，刪除後無法復原。整個帳號則需先凍結新寫入、逐處清理並複核，再移除登入身分。</p><p>範例狀態　2 / 4 步驟中斷。課堂共享資料範圍待核對，部分資料可能仍存在。請保留工作編號並聯絡管理者，切勿視為已刪除。</p></details>'
 $('#auto').onchange=e=>{write('off',!e.target.checked);write('until',0);floatState='wait';tell('已更新小窗偏好')}
 $('#consent').onchange=e=>{person.consent=e.target.checked;$('#con').textContent=(person.consent?'已模擬同意，沒有上傳':'尚未模擬同意')+' · 不影響正式帳號'}
}
function swipe(el,fn,horizontal=false){
 let a=null;el.ontouchstart=e=>{a=e.touches[0]};el.ontouchend=e=>{if(!a)return;let b=e.changedTouches[0],dx=a.clientX-b.clientX,dy=a.clientY-b.clientY
 if(horizontal)[dx,dy]=[dy,dx];if(Math.abs(dy)>55&&Math.abs(dy)>Math.abs(dx)*1.3)fn(Math.sign(dy));a=null}
}
const users=[person,seed(1)]
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return
 let [a,v]=b.dataset.act.split(':'),i=Number(v)
 switch(a){
 case 'go':go(v);break
 case 'home':if(page==='hub'){$('#pop').close();drawHero()}else go('hub');break
 case 'close':$('#pop').close();break
 case 'account':account();break
 case 'switch':user=1-user;person=users[user];hero=person.pin??person.recent[0];go('hub');window.previewDB?.refresh();tell('已切換至 '+names[user]);break
 case 'move':moveHero(i);$('[data-act="move:'+v+'"]').focus({preventScroll:true});break
 case 'pin':person.pin=person.pin===hero?null:hero;drawHero();$('[data-act=pin]').focus();tell(person.pin===null?'已取消釘選':'已釘選 '+T[hero].title);break
 case 'set':hero=i;person.pin=null;if(page!=='hub')go('hub');else{$('#pop').close();term='';$('.search input').value='';drawTools();drawHero();window.scrollTo(0,0)}break
 case 'cat':cat=v;drawTools();break
 case 'clear':term='';cat='all';$('.search input').value='';drawTools();$('.search input').focus();break
 case 'detail':detail(i);break
 case 'random':{let ids=filtered();if(!ids.length){tell('請先清除篩選條件');break}detail(ids[Math.floor(Math.random()*ids.length)]);break}
 case 'fav':{let ids=person.fav,pos=ids.indexOf(i);if(pos<0)ids.push(i);else ids.splice(pos,1)
 if(page==='hub')drawTools();else personal(page)
 if($('#pop').open){detail(i);$('#pop [data-act^=fav]').focus()}else ($('[data-act="fav:'+i+'"]')||$('#main')).focus({preventScroll:true})
 tell(pos<0?'已加入收藏':'已取消收藏');break}
 case 'share':share(v);break
 case 'copy':try{await navigator.clipboard.writeText($('#url').value);$('#msg').textContent='已複製連結'}catch{$('#url').select();$('#msg').textContent='請複製已選取的網址'}break
 case 'try':trial(i);break
 case 'answer':if(!$('#answer').dataset.submitted){$('#answer').dataset.submitted='1';window.previewDB?.record(currentTool,i)}if(i===tasks[currentTool][3])advance();else $('#answer').textContent='再想一想。'+tasks[currentTool][4];break
 case 'advance':advance();break
 default:filmAction(a,v,b)
 }
})
$('#pop').addEventListener('close',()=>{if(['profile','recent','favorites'].includes(page))personal(page);if(page==='hub'||page==='shorts')floatRoute();window.previewDB?.render()})
window.addEventListener('DOMContentLoaded',()=>go(routed(),true))
