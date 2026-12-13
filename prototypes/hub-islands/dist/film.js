'use strict'
const films=[
 ['tang-jing-ye-si-001','靜夜思 · 李白','唐詩英文',['床前明月光　Moonlight shines beside my bed.','疑是地上霜　Could it be frost upon the floor?','舉頭望明月　I lift my eyes toward the moon.','低頭思故鄉　I lower my head and think of home.','Li Bai was far from home. Moonlight looked like frost, so he looked up at the moon and felt homesick.'],30,'m51awZIYyD8',
 ['「舉頭望明月」在影片裡怎麼說？',['I lower my head.','I lift my eyes toward the moon.','I think of home.'],1,'lift my eyes 是抬起目光，toward the moon 指的是望向月亮。',8]],
 ['p14','勤奮員工與貓老闆','TOEFL',['New company policy: every employee must be industrious.','Except me.','I will nap for 18 hours to reduce stress.','I am also cutting the snack budget.','Being frugal is important when you spend everything on boxes.','industrious　勤奮的、勤勉的。Ants are known as industrious insects.','frugal　節儉的。Being frugal helped him save money for studying abroad.'],36,'Gj6faI4h3e8',
 ['貓老闆說員工都要 industrious，牠要求員工怎麼做？',['勤奮工作','節省開支','多睡一點'],0,'industrious 是勤奮的。貓老闆刪減零食預算時提到的 frugal 才是節儉的。',6]],
 ['toeic-017','企鵝的濕腳傳記','TOEIC',['Chemistry fact: ice melts at 0°C, and my iceberg is not happy about it.','Today’s headline: “Ice Is Shrinking.”','Humans need imagination to picture my future.','I just look down.','My biography will be called “Wet Feet.”','headline　標題。The headline on the front page announced the election results.','imagination　想像力。Children use their imagination to turn a cardboard box into a spaceship.','biography　傳記。She read a biography of Marie Curie.'],43.433,'nbDGrjCttxI',
 ['企鵝想把自己的故事寫成《濕腳》。哪個字是「傳記」？',['headline','imagination','biography'],2,'biography 是傳記，headline 是標題，imagination 是想像力。',29]]
]
const clock=s=>'0:'+String(Math.floor(s)).padStart(2,'0')
function quickCheck(){
 const [title,choices]=films[clip][6]
 modal('隨手一題','<small>'+films[clip][1]+' · 首次作答依本機紀錄設定儲存</small><p><b>'+title+'</b></p><div class="stack">'+choices.map((t,i)=>btn('pickClip:'+i,'<b>'+('ABC'[i])+'</b> '+t,'','outline')).join('')+'</div><small id="db-note" role="status"></small><p role="status" id="verdict">選一個答案，或回到影片找線索。</p><div class="actions">'+btn('replayCue','重看片段','play','outline')+btn('nextClip','下一支','arrow-down','primary')+'</div><p><a target="_blank" rel="noopener noreferrer" href="'+(clip===0?'https://toefu.app/tang/?ep=1':'https://toefu.app/')+'">'+(clip===0?'到 toEfu 挑戰這首詩':'到 TOEFU 練習更多單字')+' ↗</a></p>')
}
const floating=$('#float'), movie=$('#cinema'), motion=matchMedia('(prefers-reduced-motion: reduce)')
let floatState='wait',delayed,clip=0,muted=true,drag=null,oldPos=null,swipeTime=0
function followSection(){
 const channels=[
  ['Instagram','www.instagram.com/toefu.app/','<g fill="none" stroke="#c62f6b" stroke-width="2.2"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.5"/></g><circle fill="#c62f6b" cx="17.9" cy="6.2" r="1.35"/>'],
  ['Threads','www.threads.com/@toefu.app','<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" d="M20.6 8.3C19.6 4.2 16.8 2 12 2 6.2 2 3.4 5.8 3.4 12S6.5 22 12 22c4.8 0 8.1-2.4 8.1-5.9 0-3.1-2.9-5-7-5-3.4 0-5.1 1.3-5.1 3.2 0 1.6 1.4 2.6 3.2 2.6 2.7 0 4.2-2.1 4.2-5.5 0-3-1.2-4.6-3.7-4.6-1.7 0-2.8.6-3.6 1.7"/>'],
  ['TikTok','www.tiktok.com/@toefu.app','<path d="M13 2h3.6c.4 3.1 2 4.7 5 5v3.8a9.5 9.5 0 0 1-5-1.6v6.4a6.8 6.8 0 1 1-6.1-6.8v4a3 3 0 1 0 2.5 3Z"/>'],
  ['YouTube','www.youtube.com/channel/UCbLZ4z-07e3aovcN3exgT7w','<rect x="0" y="4" width="24" height="16" rx="4.5" fill="#e00015"/><path d="M10 8.3v7.4l6.4-3.7Z" fill="white"/>']
 ]
 return '<nav class="social" aria-labelledby="followTitle"><div class="followBrand">'+avatar(0)+
  '<div><h3 id="followTitle">追蹤 toEfu</h3><p>看最新短片，跟著練英文</p></div></div><div class="channels">'+
  channels.map(([name,url,mark])=>'<a target="_blank" rel="noopener noreferrer" href="https://'+url+'" aria-label="'+name+'（另開分頁）"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">'+mark+'</svg>'+name+'</a>').join('')+
  '</div></nav>'
}
function filmsSection(full=false,saved=false){
 let ids=saved?person.saved:[0,1,2]
 return '<section class="films"><div class="line"><h2>'+(saved?'收藏的短片':full?'短片放映室':'滑一下，學一點')+'</h2>'+(saved?'':btn('showmini','小窗播放','minimize-2','text'))+'</div>'+(ids.length?'<div class="covers">'+ids.map(n=>{const [file,title,t]=films[n];return btn('film:'+n,'<span><img loading="lazy" src="'+asset('/assets/'+file+'.webp')+'" alt="">'+icon('play')+'</span><b>'+title+'</b><small>'+t+' · '+clock(films[n][4])+'</small><small class=words>'+['月光、霜與思鄉','industrious · frugal','headline · imagination · biography'][n]+'</small>','','cover')}).join('')+'</div>':'<p>播放時選擇愛心，將短片加入收藏。</p>')+(saved?'':followSection())+'</section>'
}
function stopFilm(){clearTimeout(delayed);floating.hidden=true;floating.replaceChildren();if(movie.open)movie.close();movie.replaceChildren()}
function floatRoute(){
 if(!['hub','shorts'].includes(page)||movie.open||$('#pop').open)return
 if(floatState==='mini'||floatState==='bubble'){if(floating.hidden)showMini();return}
 if(page!=='hub'||floatState!=='wait'||read('off',false)||read('until',0)>Date.now())return
 clearTimeout(delayed);delayed=setTimeout(()=>{
 if(page==='hub'&&!$('#pop').open&&!movie.open&&floatState==='wait'){floatState='mini';showMini()}
 },5000)
}
function controls(full){
 return '<div class="movie-controls">'+ib('pause','暫停','pause')+(full?ib('mute',muted?'開啟原聲':'靜音',muted?'volume-x':'volume-2'):'')+'<progress aria-label="短片播放進度" max="'+films[clip][4]+'"  value="0"></progress>'+(full?'':ib('film:'+clip,'放大短片','expand'))+'</div>'
}
function media(full){
 const [file,title,,lines]=films[clip]
 return '<div class="screen"><video preload="metadata" muted playsinline poster="'+asset('/assets/'+file+'.webp')+'" src="'+asset('/assets/'+file+'.mp4')+'" aria-label="'+title+'，含原聲及片內字幕"></video><button data-act="'+(full?'pause':'film:'+clip)+'" aria-label="'+(full?'播放或暫停':'放大觀看 '+title)+'"><span class="sub"></span></button></div>'
}
function start(container,at=0){
 const vid=container.querySelector('video'),bar=container.querySelector('progress'),sub=container.querySelector('.sub'),b=container.querySelector('.movie-controls [data-act=pause]'),lines=films[clip][3]
 const sync=()=>{b.innerHTML=icon(vid.paused?'play':'pause');b.title=vid.paused?'播放':'暫停';b.setAttribute('aria-label',b.title)}
 vid.onplay=vid.onpause=sync;vid.ontimeupdate=()=>{bar.value=vid.currentTime;if(!vid.ended)sub.textContent=''}
 vid.onloadedmetadata=()=>{if(isFinite(vid.duration))bar.max=vid.duration}
 vid.onended=()=>{sync();if(container===movie&&movie.open&&movie.contains(vid)&&!$('#pop').open){quickCheck()}sub.textContent='再看一次';if(container===floating){sub.textContent='看完整短片';setTimeout(()=>{if(floating.contains(vid)&&vid.ended&&!floating.matches(':hover,:focus-within')&&!drag){floatState='bubble';showMini()}},2200)}}
 vid.onerror=()=>{sub.textContent='本機無影片，請從分享開啟原片';b.disabled=true}
 vid.muted=container===floating||muted;if(at>0&&at<films[clip][4]-.1)vid.currentTime=at
 if(!motion.matches&&!document.hidden)vid.play().catch(sync);sync()
}
function place(x,y){
 const r=floating.getBoundingClientRect(),bottom=$('#bottom').offsetHeight
 x=Math.max(6,Math.min(x,innerWidth-r.width-10));y=Math.max(6,Math.min(y,innerHeight-r.height-bottom-12))
 oldPos=[x,y];Object.assign(floating.style,{left:x+'px',top:y+'px',bottom:'auto',right:'auto'})
}
function showMini(){
 if(!['hub','shorts'].includes(page)||movie.open)return
 clearTimeout(delayed);floating.hidden=false
 floating.className=floatState
 if(floatState==='bubble'){
 floating.innerHTML=btn('showmini',avatar(0)+icon('play')+'<span class="sr">展開短片</span>','','bubblebtn')
 }else{
 floating.innerHTML='<div class="minitop"><button aria-label="切換小窗位置，也可拖曳" data-act="dock" id="grip">'+icon('grip-horizontal')+'短片</button>'+ib('shrink','縮成豆腐','minimize-2')+ib('hidefilm','今天不再顯示','x')+'</div>'+media(false)+controls(false)
 start(floating)
 const grip=$('#grip')
 grip.onpointerdown=e=>{const r=floating.getBoundingClientRect();drag=[e.clientX-r.left,e.clientY-r.top,e.clientX,e.clientY];grip.setPointerCapture(e.pointerId)}
 grip.onpointermove=e=>{if(!drag)return;if(Math.hypot(drag[2]-e.clientX,drag[3]-e.clientY)>5){grip.dataset.moved='1';place(e.clientX-drag[0],e.clientY-drag[1])}}
 grip.onpointerup=grip.onpointercancel=()=>{drag=null;setTimeout(()=>delete grip.dataset.moved,150)}
 }
 if(oldPos)place(...oldPos)
}
function playFilm(i,at=0){
 clearTimeout(delayed);floating.hidden=true;floating.replaceChildren()
 clip=(i+films.length)%films.length
 let [file,title,t,lines]=films[clip]
 movie.innerHTML='<div class="theater"><div class="line cinema-top"><b>toEfu　·　精選短片 '+(clip+1)+' / 3</b>'+ib('exitfilm','關閉播放器','x')+'</div><div class="stage">'+media(true)+controls(true)+'</div><div class="movie-caption"><h2>'+title+'</h2><div class="line">'+btn('quizClip','隨手一題','','primary')+ib('love','收藏短片','heart',person.saved.includes(clip)?'on':'','aria-pressed="'+person.saved.includes(clip)+'"')+ib('shareFilm','分享短片','share-2')+'</div><div class="line">'+btn('step:-1','上一支','arrow-up')+btn('transcript','原文','book-open')+btn('step:1','下一支','arrow-down')+'</div><div role="status" id="filmMsg"></div></div></div>'
 if(!movie.open)movie.showModal();movie.querySelector('button').focus();start(movie,at)
 swipe($('.stage'),d=>playFilm(clip+d))
}
movie.onwheel=e=>{if(!$('#pop').open&&Math.abs(e.deltaY)>36&&Date.now()-swipeTime>800){swipeTime=Date.now();playFilm(clip+Math.sign(e.deltaY))}}
movie.onkeydown=e=>{if($('#pop').open)return;if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();playFilm(clip+(e.key==='ArrowDown'?1:-1))}}
movie.addEventListener('close',()=>{movie.replaceChildren();if(page==='journey')journey();if(!$('#pop').open)floatRoute();window.previewDB?.render()})
function filmAction(a,v,b){
 const container=movie.open?movie:floating,video=container.querySelector('video')
 switch(a){
 case 'dock':if(!b.dataset.moved)place(floating.getBoundingClientRect().left>innerWidth/2?12:innerWidth,innerHeight);break
 case 'showmini':floatState='mini';showMini();floating.querySelector('[data-act=shrink]').focus({preventScroll:true});break
 case 'shrink':floatState='bubble';showMini();$('.bubblebtn').focus({preventScroll:true});break
 case 'hidefilm':{const dt=new Date();dt.setHours(24,0,0,0);write('until',dt.getTime());floatState='off';stopFilm();tell('今天不再自動顯示。可從精選短片重新開啟。');break}
 case 'pause':if(!video)return;if(video.paused)video.play().catch(()=>tell('請再點一次播放'));else video.pause();break
 case 'mute':muted=!muted;video.muted=muted;b.innerHTML=icon(muted?'volume-x':'volume-2');b.title=muted?'開啟原聲':'靜音';b.setAttribute('aria-label',b.title);break
 case 'film':playFilm(+v,b.closest('#float')?video?.currentTime:0);break
 case 'exitfilm':if(floatState==='mini')floatState='bubble';movie.close();break
 case 'step':playFilm(clip+Number(v));break
 case 'related':movie.close();detail(+v);break
 case 'love':{let l=person.saved,k=l.indexOf(clip);if(k<0)l.push(clip);else l.splice(k,1);b.classList.toggle('on',k<0);b.setAttribute('aria-pressed',k<0);$('#filmMsg').textContent=k<0?'已收藏這支短片':'已移除收藏';if(['favorites','profile'].includes(page))personal(page);break}
 case 'quizClip':video.pause();quickCheck();break
 case 'pickClip':{
 const q=films[clip][6],correct=Number(v)===q[2]
 if(!$('#verdict').dataset.counted){person.checks[clip].push(correct);window.previewDB?.record(5+clip,Number(v));$('#verdict').dataset.counted='yes'}
 all('#pop [data-act^="pickClip:"]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
 $('#verdict').textContent=correct?'答對了！'+q[3]:'再試一次。'+['找找看哪一句提到了月亮。','想想看貓老闆只要求員工做什麼。','想一想哪個字和《Wet Feet》一起出現。'][clip]
 break}
 case 'nextClip':$('#pop').close();playFilm(clip+1);break
 case 'replayCue':$('#pop').close();video.currentTime=films[clip][6][4];video.play().catch(()=>tell('請按播放繼續'));break
 case 'transcript':video.pause();modal('影片原文','<small>'+films[clip][1]+' · '+(clip?'故事與單字例句':'詩句與英文解說')+'</small><p>'+films[clip][3].map(safe).join('</p><p>')+'</p>'+btn('quizClip','隨手一題','','primary'));break
 case 'shareFilm':{
 video.pause()
 const url='https://youtube.com/shorts/'+films[clip][5]
 modal('分享原片','<p>'+films[clip][1]+' · YouTube Shorts</p><input readonly aria-label="公開影片網址" id="url" value="'+url+'"><div class="actions">'+btn('copy','複製連結','copy','primary')+'<a class="outline" target="_blank" rel="noopener noreferrer" href="'+url+'">開啟原片 ↗</a></div><p role="status" id="msg"></p>');break}

 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)all('video').forEach(v=>v.pause())})
motion.addEventListener('change',()=>{if(motion.matches)all('video').forEach(v=>v.pause())})
window.addEventListener('resize',()=>{if(!floating.hidden&&oldPos)place(...oldPos)})
document.addEventListener('focusin',e=>{if(floating.hidden||!e.target.closest('main')||floatState!=='mini'||!e.target.matches(':focus-visible'))return
 const a=e.target.getBoundingClientRect(),r=floating.getBoundingClientRect();if(a.right>r.left&&a.bottom>r.top&&a.left<r.right&&a.top<r.bottom)place(r.left>innerWidth/2?8:innerWidth,a.top>innerHeight/2?8:innerHeight)
})
window.addEventListener('DOMContentLoaded',()=>{let n=new URLSearchParams(location.search).get('clip');if(page==='shorts'&&n!==null&&/^[0-2]$/.test(n))playFilm(+n)})

