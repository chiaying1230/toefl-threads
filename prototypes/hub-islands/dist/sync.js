'use strict'
// This script is only loaded by the loopback preview, never by the offline demo.
window.previewDB=(()=>{
 const slots=[0,1].map(()=>({enabled:false,items:[],busy:0,error:false,queue:Promise.resolve()}))
 const ids=[...T.slice(0,5).map(t=>t.id),...films.map(f=>f[0])]
 const titles=[...T.slice(0,5).map(t=>t.title),...films.map(f=>f[1])]
 function render(){
  const v=$('#view')
  if(!v||!['hub','journey','privacy','profile','shorts'].includes(page))return
  let area=$('#db')
  if(!area){area=document.createElement('section');area.id='db';area.setAttribute('aria-label','本機資料庫');v.prepend(area)}
  const d=slots[user],total=d.items.reduce((n,t)=>n+t.count,0),max=Math.max(1,...d.items.map(t=>t.count))
  const note=d.busy?'連線處理中…':d.error?'無法確認同步狀態，請重新讀取。':d.enabled?'已讀回 '+total+' 次首次作答':'尚未開啟紀錄'
  const big=page==='journey'||page==='privacy'
  const button=(k,label)=>'<button data-db="'+k+'" '+(d.busy?'disabled':'')+' class="'+(k==='enable'?'primary':'outline')+'">'+label+'</button>'
  const stats=d.items.map((x,i)=>!x.count?'':'<div class="dbrow"><span>'+titles[i]+'</span><span class="dbbar"><i style="width:'+x.count/max*100+'%"></i></span><span>答對 '+x.correct+' / '+x.count+' 次</span></div>').join('')
  area.innerHTML='<div class="line"><strong>本機 Firestore · '+names[user]+'</strong><span role="status">'+note+'</span><div class="actions">'+(d.error||d.enabled?button('status','重新讀取'):'')+(!d.error&&!d.busy&&!d.enabled?button('enable','同意並開啟'):d.enabled?button('stop','停止記錄'):'')+(big?'':btn('go:journey','查看足跡','','text'))+'</div></div><small>限這台電腦的模擬器。開啟後只記錄五個學習工具與三支短片每次練習的首次作答結果、項目及時間。重新整理可讀回，停止後保留舊紀錄，關閉測試伺服器即清除。</small>'+(big&&d.enabled&&!d.error?'<div class="dbstats"><h3>資料庫讀回的練習紀錄</h3>'+(stats||'<p>還沒有紀錄。請試答一題，再回這裡查看。</p>')+'<div class="actions">'+btn('try:4','試答 READ+','','outline')+btn('go:shorts','挑選短片','','outline')+'</div></div>':'')
 }
 function post(op,extra={}){
  const slot=user,d=slots[slot]
  d.busy++;render()
  d.queue=d.queue.then(async()=>{
   try{
    const r=await fetch('/api/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,slot,...extra}),cache:'no-store',redirect:'error'})
    if(!r.ok)throw Error()
    const data=await r.json()
    if(typeof data.enabled!=='boolean'||!Array.isArray(data.items)||data.items.length!==(data.enabled?8:0))throw Error()
    d.enabled=data.enabled;d.items=data.items;d.error=false
   }catch{d.error=true}
   finally{
    d.busy--
    if(slot===user){render();if(op==='attempt'||op==='enable'||op==='stop'){
     const msg=d.error?'未確認儲存，請重新讀取。':op==='attempt'?'本機 Firestore 已讀回本次作答。':d.enabled?'已開啟本機紀錄。':'已停止記錄。'
     const el=$('#db-note');if(el)el.textContent=msg;else tell(msg)
    }}
   }
  })
  return d.queue
 }
 function record(index,choice){
  const d=slots[user]
  if(!d.enabled||d.error||index<0||index>=ids.length)return
  const el=$('#db-note');if(el)el.textContent='正在寫入本機 Firestore…'
  post('attempt',{item:ids[index],choice,id:crypto.randomUUID()})
 }
 document.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-db]')
  if(trigger&&!trigger.disabled)post(trigger.dataset.db)
 })
 window.addEventListener('DOMContentLoaded',()=>post('status'))
 return {record,refresh:()=>post('status'),render}
})()

