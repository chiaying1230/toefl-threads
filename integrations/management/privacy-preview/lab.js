'use strict'
const $=id=>document.getElementById(id)
let current,action,busy=false
const messages={
  'tool-cleared':'已清除範例 QuickDo 工作區。其他作品與模擬帳號已保留。',
  review:'發現同學參與的教室，需人工審查。尚未刪除任何資料，帳號仍可使用。',
  stopped:'模擬工作已中斷。已清除的文件無法還原。身分仍保留，暫時不能下載。請至下方重試。',
  simulated:'已完成 8 個模擬步驟，兩個測試資料庫與身分均已核對。正式帳號未受影響。'
}
function render(state){
  current=state
  $('mode').textContent=state.shared?'共用教室範例':'個人範例'
  $('inventory').textContent=['Firestore 文件 '+state.documents+' 筆','KJ 教室 '+state.ownedRooms+' 間','KJ 活動 '+state.kjEvents+' 筆',!state.identityPresent?'身分已移除':state.locked?'身分暫時鎖定':'帳號可用'].join('　／　')
  $('notice').textContent=messages[state.result?.state]||'可先下載副本，再選擇刪除單一作品或整個帳號。'
  $('preview').disabled=$('copy').disabled=state.locked
  $('quickdo').disabled=state.locked||state.result?.state==='tool-cleared'
  $('erase').textContent=state.step===8?'模擬清除完成':state.step?'從中斷步驟重試':'查看整個帳號刪除範圍'
  $('erase').disabled=state.step===8||state.result?.state==='review'
  $('fault').hidden=state.step!==0
  $('interrupt').checked=false
  Array.from($('stages').children).forEach((li,i)=>{
    li.dataset.state=i<state.step?'已完成':i===state.step&&state.result?.state==='stopped'?'未完成，等待重試':
      !i&&state.result?.state==='review'?'轉人工審查':'尚未執行'
  })
}
async function send(task,confirm){
  if(busy)return
  busy=true
  $('notice').textContent='正在處理本機範例…'
  $('output').hidden=true;$('output').textContent=''
  const requested=task==='preview'?'copy':task
  document.querySelector('main').inert=true
  try{
    const res=await fetch('simulate',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:requested,confirm})})
    if(!res.ok)throw Error()
    const data=await res.json()
    if(requested==='copy'){
      const text=JSON.stringify(data,null,2)
      if(task==='preview'){
        $('output').textContent=text;$('output').hidden=false
        $('notice').textContent='範例內容已顯示在下載按鈕下方。'
      }else{
        const a=document.createElement('a')
        a.download='toefu-demo-partial.json'
        a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),5000)
        $('notice').textContent='已送出下載要求，請檢查瀏覽器下載清單。'
      }
    }else render(data)
  }catch{
    $('notice').textContent='未能確認本機範例狀態。請重新整理查看進度，暫勿重複送出。'
  }finally{
    busy=false;document.querySelector('main').inert=false
    if(task==='preview'&&!$('output').hidden)$('output').focus()
    else if(task!=='status'){$('notice').tabIndex=-1;$('notice').focus()}
  }
}
function openDialog(tool){
  if(!current||busy)return
  action=tool?'quickdo':$('interrupt').checked&&!current.step?'interrupt':'erase'
  $('title').textContent=tool?'只清除 QuickDo？':current.step?'繼續清除剩餘資料？':'清除全部範例資料？'
  $('scope').textContent=tool?'清除 QuickDo 筆記與事件，其他作品會保留。':'範圍含 TOEFU、共用偏好、工具事件、私人筆記、獨立 KJ 資料及模擬身分。共用內容會先攔下。'
  $('expected').textContent=tool?'模擬刪除 QuickDo':'模擬刪除整個帳號'
  $('phrase').value='';$('error').textContent='';$('dialog').showModal()
}
for(const key of ['new','shared','copy','preview'])$(key).onclick=()=>send(key)
$('quickdo').onclick=()=>openDialog(true)
$('erase').onclick=()=>openDialog(false)
$('cancel').onclick=()=>$('dialog').close()
$('confirm').onclick=()=>{
  if($('phrase').value!==$('expected').textContent){
    $('error').textContent='確認文字不相符，請依上方提示輸入。尚未送出。'
    $('phrase').focus();return
  }
  $('dialog').close();send(action,$('phrase').value)
}
send('status')
