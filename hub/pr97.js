/* The original anonymous PR97 site is untouched. This copy uses the shared account only. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  let runId = null, owner = null, startedAt = 0, lastAt = 0, completed = false;
  function showGate(message) { $('hub-gate-message').textContent=message; $('hub-gate').hidden=false; }
  window.hubCanPlay = function () {
    const s = HubAccount.getState();
    if (s.status === 'preview') return true;
    if (!s.ready) { showGate('正在確認帳號，請稍候。'); return false; }
    if (!s.user) { showGate('請先登入，遊戲過程才能接續在同一個帳號下。'); return false; }
    if (HUB_CONFIG.collectionEnabled && !s.consented) { showGate('請先回入口確認紀錄說明。確認後再回來開始遊戲。'); return false; }
    return true;
  };
  window.hubBegin = function (id) {
    const s = HubAccount.getState();
    runId=id; owner=s.user && s.user.uid; startedAt=Date.now(); lastAt=startedAt; completed=false;
  };
  window.hubEvent = async function (kind, payload) {
    if (!runId) return { saved:false };
    const s=HubAccount.getState();
    if ((s.user && s.user.uid) !== owner) return { saved:false };
    const at=Date.now(), elapsedMs=at-startedAt, sinceLastMs=at-lastAt; lastAt=at;
    if (kind === 'result') completed=true;
    try { return await HubAccount.record('pr97',kind,runId,{ ...payload, elapsedMs, sinceLastMs }); }
    catch(error) { $('hub-state').textContent='本次紀錄未儲存：'+error.message; return { saved:false }; }
  };
  window.hubFinish = function (payload) {
    if (runId && !completed) void hubEvent('abandon',payload);
    runId=null; owner=null;
  };
  HubAccount.subscribe(s => {
    document.querySelectorAll('.start-btn').forEach(button => { button.disabled = !s.ready; });
    if (runId && (s.user && s.user.uid) !== owner) {
      // Never resume a previous person's game under the next account, including delayed scene callbacks.
      runId=null; location.reload(); return;
    }
    const labels={preview:'本機預覽，不會送出遊戲紀錄。',loading:'正在確認帳號…',checking:'正在確認紀錄設定…','signed-out':'尚未登入',disabled:'已登入；新紀錄上傳尚未啟用。','needs-consent':'請先回入口確認紀錄說明。',connected:'共用帳號已連線',error:'登入服務暫時無法連線'};
    $('hub-state').textContent=s.error || (s.user ? s.user.name+' · ' : '')+labels[s.status]+(s.pending ? ` · ${s.pending} 筆待同步` : '');
    $('hub-login').hidden=!!s.user; $('hub-login').disabled=!s.ready || s.status==='error';
    if (s.status==='preview' || (s.user && (!HUB_CONFIG.collectionEnabled || s.consented))) $('hub-gate').hidden=true;
  });
  $('hub-login').onclick=async () => {
    $('hub-login').disabled=true;
    try { await HubAccount.signIn(); } catch(error) { showGate(error.message || '登入未完成，請再試一次。'); }
    finally { $('hub-login').disabled=false; }
  };
})();
