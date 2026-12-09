const localOrigin='http://127.0.0.1:8002';let localWindow=null,nonce=null;
const status=document.getElementById('record-status'),bridge=document.getElementById('bridge-status');
function render(payload){
  const tbody=document.getElementById('caption-rows');tbody.replaceChildren();
  for(const row of (payload.segments||[]).slice(0,3000)){
    const tr=document.createElement('tr');
    for(const text of [String(row.start??'')+(row.end==null?'':'–'+row.end),String(row.text||''),String(row.status||'')]){const td=document.createElement('td');td.textContent=text;tr.append(td);}tbody.append(tr);
  }
}
function save(payload){
  payload={session:payload.session?Object.fromEntries(['id','title','created_at'].filter(k=>typeof payload.session[k]==='string').map(k=>[k,payload.session[k]])):null,segments:payload.segments.map(row=>{
    if(!row||typeof row!=='object'||typeof row.text!=='string')throw Error('每段字幕都需要文字欄位 text。');
    return Object.fromEntries(['id','session_id','start','end','text','status','locked','revision','updated_at','original_text','corrected_text'].filter(k=>['string','number','boolean'].includes(typeof row[k])).map(k=>[k,row[k]]));
  })};
  HubTools.assert();const text=JSON.stringify(payload);if(text.length>1000000)throw Error('字幕超過此頁同步上限，請先匯出原始檔保留完整資料。');
  render(payload);
  if(HubAccount.getState().status==='preview'){status.textContent='本機預覽：已顯示選擇的字幕，沒有送出資料。';return false;}
  const captureId=crypto.randomUUID(),parts=Math.ceil(text.length/8000);
  for(let part=0;part<parts;part++)if(!HubTools.emit('snapshot',{captureId,part,parts,text:text.slice(part*8000,(part+1)*8000)}).saved)throw Error('尚未完整保存，請保留本機字幕，連線後重試或匯出備份。');
  HubTools.emit('result',{captureId,segments:payload.segments.length});status.textContent='已加入此帳號的私人同步佇列；雲端是否完成請看入口，完成前請保留此瀏覽器。';return true;
}
document.getElementById('open-local').onclick=()=>{
  HubTools.assert();nonce=crypto.randomUUID();localWindow=window.open(localOrigin+'/#toefu-sync','toefu-local-caption');
  bridge.textContent=localWindow?'已開啟本機字幕；若尚未連接，請重新整理該本機頁面。':'請允許此網站開啟本機字幕視窗。';
};
window.addEventListener('message',event=>{
  if(event.origin!==localOrigin||event.source!==localWindow||!event.data||typeof event.data!=='object')return;
  if(event.data.type==='toefu-caption-ready'){localWindow.postMessage({type:'toefu-caption-connect',nonce},localOrigin);bridge.textContent='已連接本機字幕，等待你在本機按下送出。';return;}
  if(event.data.type!=='toefu-caption-data'||event.data.nonce!==nonce)return;
  let saved=false;try{const p=event.data.payload;if(!p||!Array.isArray(p.segments)||p.segments.length>3000)throw Error('字幕格式不正確');saved=save(p);}catch(e){status.textContent=e.message;}
  localWindow.postMessage({type:'toefu-caption-ack',nonce,saved},localOrigin);
});
document.getElementById('caption-file').onchange=async event=>{
  const file=event.target.files[0];if(!file)return;if(file.size>1000000){status.textContent='檔案超過 1 MB，請先分段保存。';return;}
  document.getElementById('caption-text').value=await file.text();
};
document.getElementById('save-text').onclick=()=>{
  try{
    const text=document.getElementById('caption-text').value.trim();if(!text)throw Error('請先貼上或選擇字幕。');
    let payload;try{const d=JSON.parse(text);payload=Array.isArray(d)?{segments:d}:d;}catch{payload={segments:[{text,status:'自行匯入'}]};}
    if(!Array.isArray(payload?.segments))throw Error('JSON 需要包含 segments 字幕陣列。');save(payload);
  }catch(e){status.textContent=e.message;}
};
