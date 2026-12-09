(function () {
  'use strict';
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || location.protocol === 'file:';
  window.HubAccount = window.createHubAccount({
    firebase: window.firebase, firebaseConfig: window.FIREBASE_CONFIG,
    appCheckKey: window.FIREBASE_APPCHECK_KEY,
    config: window.HUB_CONFIG, storage: localStorage, preview: local,
    randomUUID: () => crypto.randomUUID()
  });
  window.addEventListener('online', () => void HubAccount.retry());
  window.addEventListener('storage', event => {
    if (event.key && event.key.startsWith('toefu.hub.event.v1.')) void HubAccount.flush();
  });
})();
