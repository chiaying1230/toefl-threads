(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const targets=JSON.parse($('entry-catalog').textContent);
  const target=HubEntry.resolveTool(new URLSearchParams(location.search).get('tool'),targets);
  if(!target){$('login-title').textContent='先回工具箱選一個工具';$('login-status').textContent='這個工具連結無法辨識，請回入口重新選擇。';$('login-signin').hidden=true;$('login-description').hidden=true;return;}
  $('login-identity').classList.add('card-'+target.id);$('login-icon').src='icons/'+target.id+'.svg';
  $('login-title').textContent='接著開啟 '+target.name;
  $('login-description').textContent='先使用 Google 帳號登入。確認紀錄說明後，會自動帶你進入剛剛選的工具。';
  function error(e){
    const messages={'auth/popup-closed-by-user':'登入視窗已關閉，你可以再試一次。','auth/cancelled-popup-request':'登入正在處理，請稍候。','auth/network-request-failed':'連線中斷，請稍後再登入。','auth/unauthorized-domain':'請使用 toefu.app 的正式網址開啟登入。'};
    $('login-status').textContent=messages[e.code]||e.message||'登入未完成，請稍後重試。';
  }
  HubAccount.subscribe(state=>{
    const labels={loading:'正在確認登入狀態…',checking:'正在確認紀錄說明…','signed-out':'使用 Google 登入，就能接續自己的學習紀錄。','needs-consent':'登入完成。請先確認下方紀錄說明，完成後自動開啟工具。',connected:'準備好囉，正在開啟工具…',preview:'本機預覽：展示登入頁面，不連線正式帳號。',error:'目前無法連線，請重新整理再試。',disabled:'資料同步暫停，請回工具箱查看狀態。'};
    $('login-status').textContent=state.error||labels[state.status]||'';
    $('login-signin').hidden=!!state.user;$('login-signin').disabled=!state.ready||state.status==='preview'||state.status==='checking';
    $('login-switch').hidden=!state.user;$('login-user').hidden=!state.user;$('login-user').textContent=state.user?state.user.name:'';
    $('consent').hidden=state.status!=='needs-consent';
  });
  $('login-signin').onclick=async()=>{const button=$('login-signin');button.disabled=true;try{await HubAccount.signIn();}catch(e){error(e);}finally{button.disabled=false;}};
  $('login-switch').onclick=()=>HubAccount.signOut().catch(error);
  $('accept').onclick=async()=>{const button=$('accept');button.disabled=true;try{await HubAccount.consent();}catch(e){error(e);}finally{button.disabled=false;}};
  HubEntry.createContinuation({account:HubAccount,target,navigate:url=>{
    const s=HubAccount.getState();
    if(!s.user||!s.consented)return;
    try{
      const key='toefu.islands.1:prefs:user:'+s.user.uid;
      const prefs=JSON.parse(localStorage.getItem(key)||'{}');
      const id=targets.findIndex(t=>t.id===target.id)-1;
      const recent=Array.isArray(prefs.recent)?prefs.recent:[];
      if(id>=0)localStorage.setItem(key,JSON.stringify({...prefs,recent:[id,...recent.filter(n=>n!==id)].slice(0,8)}));
    }catch{} // Blocked local storage must not prevent login continuation.
    location.replace(target.id==='toefu'?'/index.html':url);
  },onError:error});
})();
