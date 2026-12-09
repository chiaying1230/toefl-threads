(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  let runId=null,owner=null,lastError='',recoveredUid=null;
  const recorder=createReadplusRecorder({enqueue:(...args)=>HubAccount.enqueue(...args),userId:()=>HubAccount.getState().user?.uid||null,randomUUID:()=>crypto.randomUUID(),storage:localStorage});
  function gate(text){$('hub-gate-message').textContent=text;$('hub-gate').hidden=false;}
  function error(e){lastError='紀錄尚未完整儲存：'+e.message+' 請保留此頁並匯出完整紀錄。';$('hub-state').textContent=lastError;}
  window.hubReadplusPrefix=cls=>{
    const uid=HubAccount.getState().user?.uid||'preview';
    return 'toefu.readplus.v1:'+uid.length+':'+uid+':'+cls.length+':'+cls+':';
  };
  window.hubReadplusRun=()=>runId||'not-started';
  window.hubReadplusCanPlay=()=>{
    const s=HubAccount.getState();
    if(s.status==='preview')return true;
    if(!s.ready){gate('正在確認登入狀態。');return false;}
    if(!s.user){gate('請使用 Google 登入，讓每次閱讀紀錄保留在自己的帳號。');return false;}
    if(HUB_CONFIG.collectionEnabled&&!s.consented){gate('請先回工具入口確認閱讀與作答紀錄說明。');return false;}
    return true;
  };
  window.hubReadplusBegin=session=>{
    owner=HubAccount.getState().user?.uid||null;
    $('hub-session').textContent='本次：'+session.cls+'／'+session.sid;
    try{runId=(HubAccount.getState().consented?recorder.begin(session):null)||crypto.randomUUID();return true;}
    catch(e){error(e);return false;}
  };
  window.hubReadplusCapture=(session,force)=>{try{recorder.capture(session,force);}catch(e){error(e);}};
  window.hubReadplusFinish=session=>{try{recorder.finish(session);}catch(e){error(e);}runId=null;};
  window.addEventListener('pagehide',()=>{const s=window.__rp9?.S;if(s)hubReadplusCapture(s,true);});
  document.addEventListener('visibilitychange',()=>{const s=window.__rp9?.S;if(document.hidden&&s)hubReadplusCapture(s,true);});
  HubAccount.subscribe(s=>{
    if(!s.consented)recoveredUid=null;
    if(s.consented&&recoveredUid!==s.user.uid){recoveredUid=s.user.uid;try{recorder.recover();lastError='';}catch(e){error(e);}}
    if(runId&&(s.user?.uid||null)!==owner){runId=null;location.reload();return;}
    const labels={preview:'本機預覽，不會送出閱讀紀錄。',loading:'正在確認帳號…',checking:'正在確認紀錄設定…','signed-out':'尚未登入',disabled:'已登入；新紀錄上傳尚未啟用。','needs-consent':'請回入口確認紀錄說明。',connected:'閱讀紀錄同步已啟用',error:'暫時無法連線'};
    $('hub-state').textContent=lastError||s.error||labels[s.status]+(s.pending?` · ${s.pending} 筆待同步`:'');
    $('btnGo').disabled=!s.ready;
    $('hub-login').hidden=!!s.user;$('hub-login').disabled=!s.ready;
    if(s.status==='preview'||(s.user&&(!HUB_CONFIG.collectionEnabled||s.consented)))$('hub-gate').hidden=true;
    // Never call the original public/unauthenticated endpoint from the new shared-account edition.
    if(window.__rp9)window.__rp9.CONFIG.ai.url=s.consented?(HUB_CONFIG.readplusAiUrl||''):'';
    if(location.hash==='#teacher'&&typeof renderTeacher==='function')renderTeacher(true);
  });
  $('hub-login').onclick=async()=>{try{await HubAccount.signIn();}catch(e){gate(e.message);}};
  const teacher=$('teacher');
  const sessionLabel=document.createElement('span');sessionLabel.id='hub-session';$('hub-bar').append(sessionLabel);
  const exportButton=document.createElement('button');exportButton.textContent='匯出本次紀錄';exportButton.style.cssText='font:inherit;padding:4px 10px;border-radius:8px';
  exportButton.onclick=()=>{
    const session=window.__rp9?.S;if(!session){$('hub-state').textContent='請先開始一次閱讀。';return;}
    const {_t0,...data}=session;
    const url=URL.createObjectURL(new Blob([JSON.stringify({...data,runId},null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='readplus-session.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $('hub-bar').append(exportButton);
  const note=document.createElement('p');note.className='note';
  note.textContent='此整合版目前僅顯示本帳號在這台裝置上的閱讀紀錄。跨帳號的全班檢視尚未開放；輸入班級代碼不會取得其他人的資料。';
  teacher.prepend(note);
  const info=document.createElement('p');info.className='note';info.textContent='閱讀路徑使用滑鼠／觸控指讀，不會開啟攝影機。AI 後端尚未接通時，使用系統提示與關鍵詞比對。';
  $('sStart').prepend(info);
})();
