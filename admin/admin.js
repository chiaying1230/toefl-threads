'use strict'
const $=id=>document.getElementById(id)
const names={toefu:'TOEFU',pr97:'資優？績優！','where-they-sit':'他們坐在哪裡？',zhuyin:'注音碰！2',readplus:'READ+',kj:'KJ 島嶼',quickdo:'QuickDo',caption:'即時字幕'}
const kinds={open:'開啟',start:'開始',choice:'選擇',result:'結果',message:'訊息',abandon:'中止',trace:'歷程',snapshot:'狀態',page:'翻頁',hint:'提示',action:'操作'}
const dates=[['2026-12-07','2026-12-13'],['2026-11-30','2026-12-06'],['2026-11-23','2026-11-29']]
for(const [key,options] of [['tool',names],['kind',kinds]])for(const [value,label] of Object.entries(options))$(key).add(new Option(label,value))
const add=(root,tag,value='')=>{const el=document.createElement(tag);el.textContent=value;root.append(el);return el}
let week,serial=0
function draw(){
 const tool=$('tool').value,kind=$('kind').value
 for(const id of ['chart','insight','rows'])$(id).replaceChildren()
 if(!week)return
 const match=t=>tool==='all'||t===tool
 const list=week.popularity.filter(r=>match(r.tool))
 const visible=week.csvRows.filter(r=>match(r.tool)&&(kind==='all'||kind===r.kind))
 const pairs=week.pairs.filter(r=>match(r.left)||match(r.right))
 for(const r of list){
   const b=add($('chart'),'button');b.className='line'
   b.onclick=()=>{$('tool').value=tool==='all'?r.tool:'all';draw();$('tool').focus()}
   const avatar=add(b,'span');avatar.className='face t'+Object.keys(names).indexOf(r.tool)
   const title=add(b,'b',names[r.tool]),bar=add(title,'progress')
   bar.max=week.popularity[0].activeAccounts;bar.value=r.activeAccounts;bar.setAttribute('aria-hidden','true')
   add(b,'span',r.activeAccounts+' 人')
   add(b,'small',r.returnRate===null?'回訪隱藏':'回訪 '+Math.round(r.returnRate*100)+'%')
 }
 if(!list.length)add($('chart'),'p','樣本不足或沒有可顯示的資料。')
 const top=list.filter(r=>r.returnRate!==null).sort((a,b)=>b.returnRate-a.returnRate)[0]
 if(top)add($('insight'),'b',names[top.tool]+' 約有 '+top.returningAccounts+' 個帳號在本週再次使用。')
 else add($('insight'),'p','回訪人數未達顯示條件。')
 for(const p of pairs)add($('insight'),'p',names[p.left]+' × '+names[p.right]+'　約 '+p.accounts+' 人')
 if(!pairs.length)add($('insight'),'p','無可顯示的跨作品組合。')
 for(const r of visible){
   const tr=add($('rows'),'tr')
   for(const v of [names[r.tool],kinds[r.kind]+' · '+r.kind,r.activeAccounts,r.events])add(tr,'td',v)
 }
 if(!visible.length)add(add($('rows'),'tr'),'td','沒有可顯示的事件。').colSpan=4
 $('msg').textContent='本週有 '+list.length+' 款作品符合顯示條件。'+(tool==='all'?'':'再點選作品可返回全部。')
 $('approval').textContent=week.csvApproved?'本週允許匯出虛構彙總資料。':'此週只提供檢視，尚未核准匯出。'
 $('export').disabled=!week.csvApproved||!visible.length
}
async function load(csv=false){
 const id=++serial, [from,to]=dates[$('week').value]
 const params=csv?{tool:$('tool').value,kind:$('kind').value,format:'csv'}:{}
 $('export').disabled=true
 if(!csv){week=null;draw();$('approval').textContent='';$('msg').textContent='載入範例週報中…'}
 try{
   const res=await fetch('report',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({from,to,...params})})
   if(!res.ok)throw Error(res.status===429?'查詢頻繁，請稍候一分鐘再試。':'週報尚未核准或無法連線。')
   if(csv){
     const file=await res.blob()
     if(id!==serial)return
     const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='toefu-demo-'+from+'.csv';a.click()
     setTimeout(()=>URL.revokeObjectURL(a.href),2000)
     $('export').disabled=false
   }else{
     const data=await res.json();if(id!==serial)return
     week=data;draw()
   }
 }catch(e){if(id===serial)$(csv?'approval':'msg').textContent=e.message+' 請重新選取統計週。'}
}
if(location.origin==='http://127.0.0.1:4196'){
 $('week').onchange=()=>load()
 $('tool').onchange=$('kind').onchange=draw
 $('export').onclick=()=>load(true)
 load()
}else for(const e of document.querySelectorAll('button,select'))e.disabled=true
