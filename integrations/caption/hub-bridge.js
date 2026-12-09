/* Local-only caption UI bridge. No microphone permission or audio upload is added. */
export function attachCaptionHub(getCurrent){
  if(!['127.0.0.1','localhost'].includes(location.hostname))return;
  const target='https://toefu.app',panel=document.createElement('section');
  panel.style.cssText='position:fixed;top:58px;right:16px;z-index:300;max-width:350px;background:white;color:#17283e;border:1px solid #bacbe5;border-radius:12px;padding:14px;font:14px/1.7 system-ui;box-shadow:0 5px 25px #0002';
  const label=document.createElement('strong');label.textContent='同步字幕到共用帳號';panel.append(label);
  const info=document.createElement('p');info.textContent='只送出目前聽打的文字、辨識／校正狀態及時間；錄音留在本機。請先在工具入口登入。';panel.append(info);
  const send=document.createElement('button');send.type='button';send.textContent='將目前字幕送到帳號';send.disabled=true;panel.append(send);
  const status=document.createElement('p');status.setAttribute('role','status');status.textContent='尚未連接共用入口';panel.append(status);
  const close=document.createElement('button');close.textContent='關閉同步面板';close.onclick=()=>panel.hidden=true;panel.append(close);document.body.append(panel);
  let peer=null,nonce=null;
  window.addEventListener('message',event=>{
    if(event.origin!==target||event.source!==window.opener||!event.data||typeof event.data!=='object')return;
    if(event.data.type==='toefu-caption-connect'&&/^[a-f0-9-]{36}$/.test(event.data.nonce||'')){
      peer=event.source;nonce=event.data.nonce;send.disabled=false;status.textContent='已連接入口；按下送出才會同步目前聽打。';
    }
    if(event.source===peer&&event.data.type==='toefu-caption-ack'&&event.data.nonce===nonce)status.textContent=event.data.saved?'已加入該帳號的同步佇列，雲端狀態請看入口。':'尚未保存；請保留本機字幕並在入口重試。';
  });
  send.onclick=()=>{
    if(!peer||!nonce)return;
    const current=getCurrent();if(!current.session){status.textContent='請先開啟一筆聽打。';return;}
    const segments=[...current.segments.values()].map(row=>Object.fromEntries(['id','session_id','start','end','text','status','locked','revision','updated_at','original_text','corrected_text'].filter(k=>k in row).map(k=>[k,row[k]])));
    if(segments.length>3000||JSON.stringify(segments).length>1000000){status.textContent='字幕過多，請先使用原本的 JSON 匯出保留完整檔案。';return;}
    peer.postMessage({type:'toefu-caption-data',nonce,payload:{session:{id:current.session.id,title:current.session.title,created_at:current.session.created_at},segments}},target);status.textContent='正在交給共用入口保存…';
  };
  if(window.opener)window.opener.postMessage({type:'toefu-caption-ready'},target);
}
