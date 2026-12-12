'use strict'
const films=[
 ['moon','跟著唐詩學英文',0,['舉頭望明月','抬頭看，英文怎麼說？','look up','look up at the moon']],
 ['class','坐在一起，就算融合嗎？',2,['坐在同一間教室','每個人都能參與嗎？','有人用說的，有人用寫的','讓每個人都有表達的機會']],
 ['fox','資優生一定都考第一？',1,['每一科都要滿分？','有人擅長解題','有人擅長創作','每個人的強項都不同']]
]
const floating=$('#float'), movie=$('#cinema'), motion=matchMedia('(prefers-reduced-motion: reduce)')
let floatState='wait',delayed,clip=0,muted=true,drag=null,oldPos=null,swipeTime=0
function filmsSection(full=false,saved=false){
 let ids=saved?person.saved:[0,1,2]
 return '<section class="films"><div class="line"><h2>'+(saved?'收藏的短片':full?'短片放映室':'滑一下，學一點')+'</h2>'+(saved?'':btn('showmini','小窗播放','minimize-2','text'))+'</div>'+(ids.length?'<div class="covers">'+ids.map(n=>{const [file,title,t]=films[n];return btn('film:'+n,'<span><img loading="lazy" src="'+asset('/assets/'+file+'.webp')+'" alt="">'+icon('play')+'</span><b>'+title+'</b><small>'+T[t].title+' · 示範 12 秒</small>','','cover')}).join('')+'</div>':'<p>播放時選擇愛心，將短片加入收藏。</p>')+(saved?'':'<div class="social"><strong>追蹤 toEfu</strong>'+[['Instagram','www.instagram.com/toefu.app/'],['Threads','www.threads.com/@toefu.app'],['TikTok','www.tiktok.com/@toefu.app'],['YouTube','www.youtube.com/channel/UCbLZ4z-07e3aovcN3exgT7w']].map(([t,u])=>'<a target="_blank" rel="noopener noreferrer" href="https://'+u+'">'+t+icon('external-link')+'</a>').join('')+'</div>')+'</section>'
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
 return '<div class="movie-controls">'+ib('pause','暫停','pause')+(full?ib('mute',muted?'開啟音樂':'靜音',muted?'volume-x':'volume-2'):'')+'<progress aria-label="短片播放進度" max="12" value="0"></progress>'+(full?'':ib('film:'+clip,'放大短片','expand'))+'</div>'
}
function media(full){
 const [file,title,,lines]=films[clip]
 return '<div class="screen"><video preload="metadata" muted playsinline poster="'+asset('/assets/'+file+'.webp')+'" src="'+asset('/assets/'+file+'.mp4')+'" aria-label="'+title+'，背景音樂，無旁白"></video><button data-act="'+(full?'pause':'film:'+clip)+'" aria-label="'+(full?'播放或暫停':'放大觀看 '+title)+'"><span class="sub">'+lines[0]+'</span></button></div>'
}
function start(container,at=0){
 const vid=container.querySelector('video'),bar=container.querySelector('progress'),sub=container.querySelector('.sub'),b=container.querySelector('[data-act=pause]'),lines=films[clip][3]
 const sync=()=>{b.innerHTML=icon(vid.paused?'play':'pause');b.title=vid.paused?'播放':'暫停';b.setAttribute('aria-label',b.title)}
 vid.onplay=vid.onpause=sync;vid.ontimeupdate=()=>{bar.value=vid.currentTime;sub.textContent=lines[Math.min(3,Math.floor(vid.currentTime/3))]}
 vid.onended=()=>{sync();sub.textContent='再看一次';if(container===floating){sub.textContent='看完整短片';setTimeout(()=>{if(floating.contains(vid)&&vid.ended&&!floating.matches(':hover,:focus-within')&&!drag){floatState='bubble';showMini()}},2200)}}
 vid.onerror=()=>{sub.textContent='暫時無法播放';b.disabled=true}
 vid.muted=container===floating||muted;if(at>0&&at<11.9)vid.currentTime=at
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
 floating.innerHTML='<div class="minitop"><button aria-label="切換小窗位置，也可拖曳" data-act="dock" id="grip">'+icon('grip-horizontal')+'示範</button>'+ib('shrink','縮成豆腐','minimize-2')+ib('hidefilm','今天不再顯示','x')+'</div>'+media(false)+controls(false)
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
 movie.innerHTML='<div class="theater"><div class="line cinema-top"><b>toEfu　·　示範短片 '+(clip+1)+' / 3</b>'+ib('exitfilm','關閉播放器','x')+'</div><div class="stage">'+media(true)+controls(true)+'</div><div class="movie-caption"><h2>'+title+'</h2><div class="line">'+btn('related:'+t,'體驗 '+T[t].title,'','primary')+ib('love','收藏短片','heart',person.saved.includes(clip)?'on':'','aria-pressed="'+person.saved.includes(clip)+'"')+ib('shareFilm','分享短片','share-2')+'</div><div class="line">'+btn('step:-1','上一支','arrow-up')+btn('transcript','文字稿','book-open')+btn('step:1','下一支','arrow-down')+'</div><div role="status" id="filmMsg"></div></div></div>'
 if(!movie.open)movie.showModal();movie.querySelector('button').focus();start(movie,at)
 swipe(movie,d=>playFilm(clip+d))
}
movie.onwheel=e=>{if(Math.abs(e.deltaY)>36&&Date.now()-swipeTime>800){swipeTime=Date.now();playFilm(clip+Math.sign(e.deltaY))}}
movie.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();playFilm(clip+(e.key==='ArrowDown'?1:-1))}}
movie.addEventListener('close',()=>{movie.replaceChildren();if(!$('#pop').open)floatRoute()})
function filmAction(a,v,b){
 const container=movie.open?movie:floating,video=container.querySelector('video')
 switch(a){
 case 'dock':if(!b.dataset.moved)place(floating.getBoundingClientRect().left>innerWidth/2?12:innerWidth,innerHeight);break
 case 'showmini':floatState='mini';showMini();floating.querySelector('[data-act=shrink]').focus({preventScroll:true});break
 case 'shrink':floatState='bubble';showMini();$('.bubblebtn').focus({preventScroll:true});break
 case 'hidefilm':{const dt=new Date();dt.setHours(24,0,0,0);write('until',dt.getTime());floatState='off';stopFilm();tell('今天不再自動顯示。可從精選短片重新開啟。');break}
 case 'pause':if(!video)return;if(video.paused)video.play().catch(()=>tell('請再點一次播放'));else video.pause();break
 case 'mute':muted=!muted;video.muted=muted;b.innerHTML=icon(muted?'volume-x':'volume-2');b.title=muted?'開啟音樂':'靜音';b.setAttribute('aria-label',b.title);break
 case 'film':playFilm(+v,b.closest('#float')?video?.currentTime:0);break
 case 'exitfilm':movie.close();break
 case 'step':playFilm(clip+Number(v));break
 case 'related':movie.close();detail(+v);break
 case 'love':{let l=person.saved,k=l.indexOf(clip);if(k<0)l.push(clip);else l.splice(k,1);b.classList.toggle('on',k<0);b.setAttribute('aria-pressed',k<0);$('#filmMsg').textContent=k<0?'已收藏這支短片':'已移除收藏';if(['favorites','profile'].includes(page))personal(page);break}
 case 'transcript':video.pause();modal('短片文字稿','<p>'+films[clip][3].join('</p><p>')+'</p><small>示範配樂，無旁白。關閉後可繼續播放。</small>');break
 case 'shareFilm':video.pause();modal('分享示範短片','<p>只有具備此私人試用站存取權的人才能觀看。</p><input readonly aria-label="試用短片網址" id="url" value="'+safe(location.origin+'/shorts/?clip='+clip)+'"><div class="actions">'+btn('copy','複製連結','copy','primary')+'</div><p role="status" id="msg"></p>');break
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)all('video').forEach(v=>v.pause())})
motion.addEventListener('change',()=>{if(motion.matches)all('video').forEach(v=>v.pause())})
window.addEventListener('resize',()=>{if(!floating.hidden&&oldPos)place(...oldPos)})
document.addEventListener('focusin',e=>{if(floating.hidden||!e.target.closest('main')||floatState!=='mini'||!e.target.matches(':focus-visible'))return
 const a=e.target.getBoundingClientRect(),r=floating.getBoundingClientRect();if(a.right>r.left&&a.bottom>r.top&&a.left<r.right&&a.top<r.bottom)place(r.left>innerWidth/2?8:innerWidth,a.top>innerHeight/2?8:innerHeight)
})
window.addEventListener('DOMContentLoaded',()=>{let n=new URLSearchParams(location.search).get('clip');if(page==='shorts'&&n!==null&&/^[0-2]$/.test(n))playFilm(+n)})
