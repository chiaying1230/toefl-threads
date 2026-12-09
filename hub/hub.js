(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const status = { loading:'正在確認登入狀態…', preview:'本機預覽：不連線正式帳號，也不送出紀錄。', 'signed-out':'尚未登入。已接入的工具會共用同一個 Google 帳號。', checking:'正在確認紀錄設定…', disabled:'已登入。新的跨工具紀錄尚未啟用上傳。', 'needs-consent':'登入完成。請先確認下方紀錄說明。', connected:'已登入，紀錄同步已啟用。', error:'目前無法連線，請稍後重試。' };
  let firstOpen = false;
  HubAccount.subscribe(s => {
    $('account-status').textContent = s.error || status[s.status];
    $('signin').hidden = !!s.user; $('signin').disabled = !s.ready || s.status === 'preview' || s.status === 'error';
    $('signout').hidden = !s.user; $('account-name').hidden = !s.user;
    $('account-name').textContent = s.user ? s.user.name : '';
    $('consent').hidden = s.status !== 'needs-consent';
    $('sync').hidden = !s.user || (!s.pending && !s.error);
    $('sync-status').textContent = s.error || `${s.pending} 筆紀錄等待同步。`;
    if (s.consented && !firstOpen) { firstOpen = true; void HubAccount.record('hub','open',crypto.randomUUID(),{ page:'hub' }).catch(showError); }
    if (!s.user) firstOpen = false;
  });
  function showError(error) { $('account-status').textContent = error.message || '操作未完成，請稍後重試。'; }
  $('signin').onclick = async () => { $('signin').disabled = true; try { await HubAccount.signIn(); } catch(error) { showError(error); } finally { $('signin').disabled = false; } };
  $('signout').onclick = () => HubAccount.signOut().catch(showError);
  $('accept').onclick = async () => { $('accept').disabled = true; try { await HubAccount.consent(); } catch(error) { showError(error); } finally { $('accept').disabled = false; } };
  $('retry').onclick = () => HubAccount.retry().catch(showError);
  $('export').onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(HubAccount.exportPending(),null,2)],{type:'application/json'}));
    const a = document.createElement('a'); a.href=url; a.download='toefu-pending-records.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const targets=JSON.parse(document.getElementById('share-catalog').textContent);
  document.querySelectorAll('[data-tool]').forEach(link => link.addEventListener('click', event => {
    const state=HubAccount.getState(),target=HubEntry.resolveTool(link.dataset.tool,targets);
    if (state.user && state.consented && target) {
      event.preventDefault();
      void HubAccount.record('hub','open',crypto.randomUUID(),{ tool:link.dataset.tool }).catch(showError);
      location.assign(target.destination);
    }
  }));
})();
