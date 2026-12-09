(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const items=JSON.parse($('share-catalog').textContent),byId=new Map(items.map(item=>[item.id,item]));
  const dialog=$('share-dialog');let selected=items[0],returnFocus=null;
  function select(id){
    const item=byId.get(id);if(!item)return;
    selected=item;$('share-select').value=item.id;$('share-title').textContent='分享 '+item.name;
    $('share-qr').src='qr/'+item.id+'.svg';$('share-qr').alt=item.name+'的 QR code';
    $('share-url').value=item.url;$('share-download').href='qr/'+item.id+'.png';$('share-download').download=item.id==='hub'?'toefu-toolbox-qr.png':item.id+'-qr.png';
    $('scan-note').textContent=item.id==='caption'?'掃碼可開啟字幕同步頁；即時辨識仍需要本機服務。':'掃碼直接用瀏覽器開啟，不需要 ChatGPT 帳號。';
    $('share-status').textContent='';
  }
  document.querySelectorAll('[data-share]').forEach(link=>link.addEventListener('click',event=>{
    if(typeof dialog.showModal!=='function')return;
    event.preventDefault();returnFocus=link;select(link.dataset.share);dialog.showModal();
  }));
  $('share-select').addEventListener('change',()=>select($('share-select').value));
  $('share-close').onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>returnFocus?.focus());
  $('share-copy').onclick=async()=>{
    try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(selected.url);$('share-status').textContent='連結已複製，可以貼給朋友了。';}
    catch{$('share-url').focus();$('share-url').select();$('share-status').textContent='請長按或選取上方網址，複製後分享。';}
  };
  $('share-native').hidden=typeof navigator.share!=='function';
  $('share-native').onclick=async()=>{
    try{await navigator.share({title:selected.name,text:'一起來探索 '+selected.name,url:selected.url});}
    catch(error){if(error.name!=='AbortError')$('share-status').textContent='這個瀏覽器暫時無法分享，請複製連結或下載 QR 圖片。';}
  };
  document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
    const group=button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
    let count=0;document.querySelectorAll('.card[data-category]').forEach(card=>{card.hidden=group!=='all'&&card.dataset.category!==group;if(!card.hidden)count++;});
    $('tool-count').textContent=count+' 個工具';
  }));
  function nav(){const section=location.hash==='#account'?'account':'tools';document.querySelectorAll('[data-nav]').forEach(link=>{if(link.dataset.nav===section)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});}
  addEventListener('hashchange',nav);nav();
})();
