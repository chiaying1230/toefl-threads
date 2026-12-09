(function(){
  'use strict';
  const $=id=>document.getElementById(id),tool=document.querySelector('meta[name="hub-tool"]').content;
  let owner=null,started=false,runId=crypto.randomUUID(),resolveReady,dataError='';
  const ready=new Promise(resolve=>resolveReady=resolve);
  function error(e){dataError=e.message||String(e);$('hub-data-state').textContent=dataError;}
  function check(){const s=HubAccount.getState();if(s.status==='preview')return; if(!s.consented||s.user?.uid!==owner)throw Error('帳號或同意狀態已變更，請重新整理。');}
  function emit(kind,payload){try{check();return HubAccount.enqueue(tool,kind,runId,payload);}catch(e){error(e);return {saved:false};}}
  function makeStore(uid,preview){
    const db=preview?null:firebase.firestore();
    const ref=key=>db.collection('hubUsers').doc(uid).collection('workspaces').doc(tool+'_'+key);
    const remote=preview?null:{
      async read(key){check();const snap=await ref(key).get({source:'server'});check();return snap.exists?snap.data():null;},
      async write(key,revision,data){check();return db.runTransaction(async tx=>{
        check();const snap=await tx.get(ref(key)),current=snap.exists?snap.data():null;
        if(current?.data===data)return current.revision;
        if((current?.revision||0)!==revision)throw Error('另一個分頁或裝置已更新工作區。此裝置的修改已保留，請先匯出備份，再重新開啟；不會覆蓋雲端版本。');
        check();const next=revision+1;tx.set(ref(key),{tool,key,data,revision:next,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});return next;
      });}
    };
    return createHubPrivateStore({uid,storage:localStorage,remote,onError:error,onStatus:text=>{if(!dataError)$('hub-data-state').textContent=text;},record:(key,data)=>{
      if(!['tasks','tags','goals','moods','memo','logs','timers'].includes(key))return;
      const changeId=crypto.randomUUID(),parts=Math.ceil(data.length/8000);
      for(let part=0;part<parts;part++)if(!emit('snapshot',{key,changeId,part,parts,text:data.slice(part*8000,(part+1)*8000)}).saved&& !preview)throw Error('完整歷程尚未全部排入同步，請保留工作區並匯出備份。');
    }});
  }
  window.HubTools={ready,emit,store:null,storageKey:key=>'toefu.tool.v2:'+owner.length+':'+owner+':'+tool+':'+key,assert:check};
  if(tool==='quickdo'){
    const reload=document.createElement('button');reload.type='button';reload.textContent='載入雲端版本（保留本機備份）';
    reload.onclick=()=>{try{check();HubTools.store.resetToCloud();location.reload();}catch(e){error(e);}};
    $('hub-bar').append(reload);
  }
  $('hub-login').onclick=()=>HubAccount.signIn().catch(error);
  $('hub-retry').onclick=()=>{HubAccount.retry().catch(error);HubTools.store?.flush();};
  $('hub-signout').onclick=()=>HubAccount.signOut().catch(error);
  $('hub-export').onclick=()=>{
    const data={tool,pending:HubAccount.exportPending(),workspace:HubTools.store?.export()};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download=tool+'-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  HubAccount.subscribe(s=>{
    const preview=s.status==='preview';
    const labels={loading:'正在確認帳號…',checking:'正在確認紀錄說明…','signed-out':'請使用 Google 登入。','needs-consent':'請回入口確認新增工具的紀錄說明。',connected:'共用帳號已連線',error:'連線失敗，請重新連線。',preview:'本機預覽，不連線正式資料。'};
    $('hub-state').textContent=s.error||labels[s.status]||s.status;
    $('hub-gate-message').textContent=$('hub-state').textContent;
    $('hub-login').disabled=!s.ready;$('hub-login').hidden=!!s.user;$('hub-signout').hidden=!s.user;
    if(started&&(!preview&&s.user?.uid!==owner)){location.reload();return;}
    $('hub-gate').hidden=preview||s.consented;
    if(!started&&(preview||s.consented)){
      owner=s.user?.uid||'preview';started=true;HubTools.store=makeStore(owner,preview);resolveReady();
    }
  });
  window.addEventListener('online',()=>HubTools.store?.flush());
})();
