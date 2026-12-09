/* Shared Firebase identity. No migration, token handoff or writes to TOEFU users/{uid}. */
(function (root) {
  'use strict';
  function createHubAccount(options) {
    const { firebase, storage, config, preview = false } = options;
    const tools = new Set(['hub', 'pr97', 'readplus', 'where-they-sit', 'zhuyin', 'quickdo', 'kj', 'caption']);
    const kinds = new Set(['open', 'start', 'choice', 'result', 'message', 'abandon', 'trace', 'snapshot', 'page', 'hint', 'action']);
    const listeners = new Set();
    const state = { ready: false, user: null, consented: false, status: 'loading', pending: 0, error: '' };
    let auth, db, epoch = 0, flushing = false;
    const prefix = uid => 'toefu.hub.event.v1.' + uid.length + ':' + uid + ':';
    const key = (uid, id) => prefix(uid) + id;
    const emit = () => listeners.forEach(fn => fn({ ...state }));
    function queue(uid) {
      const records = [];
      for (let i = 0; i < storage.length; i++) {
        const name = storage.key(i);
        if (!name || !name.startsWith(prefix(uid))) continue;
        const record = JSON.parse(storage.getItem(name));
        if (!record || record.uid !== uid || name !== key(uid, record.id)) throw new Error('暫存紀錄格式不正確，請保留網站資料並聯絡管理者。');
        records.push(record);
      }
      return records.sort((a,b) => a.clientAt-b.clientAt || a.id.localeCompare(b.id));
    }
    function pending(uid) {
      if (state.user && state.user.uid === uid) state.pending = queue(uid).length;
      emit();
    }
    function current(uid, token) { return epoch === token && state.user && state.user.uid === uid; }
    async function flush() {
      if (flushing || !state.user || !state.consented || !config.collectionEnabled) return;
      const uid = state.user.uid, token = epoch;
      flushing = true;
      try {
        while (current(uid, token) && state.consented) {
          const item = queue(uid)[0];
          if (!item) break;
          const { id, ...data } = item;
          const ref = db.collection('hubUsers').doc(uid).collection('events').doc(id);
          try {
            await ref.set({ ...data, receivedAt: firebase.firestore.FieldValue.serverTimestamp() });
          } catch (error) {
            if (!current(uid, token)) break;
            // A response can be lost after a successful create. Confirm the same event before retrying.
            const seen = await ref.get({ source: 'server' }).catch(() => null);
            if (!seen || !seen.exists || Object.keys(data).some(k => seen.data()[k] !== data[k])) throw error;
          }
          if (!current(uid, token)) break;
          // Each event has its own key: acknowledgement cannot overwrite another tab's new events.
          storage.removeItem(key(uid, id));
          pending(uid);
          state.error = '';
        }
      } catch (error) {
        if (current(uid, token)) { state.error = '尚未同步；請保留此瀏覽器，連線後重試或匯出紀錄。'; emit(); }
      } finally {
        flushing = false;
        if (state.user && epoch !== token && state.consented) void flush();
      }
    }
    async function changed(user) {
      const token = ++epoch;
      state.user = user ? { uid: user.uid, name: user.displayName || '學習者' } : null;
      state.consented = false; state.pending = 0; state.error = '';
      state.status = user ? (config.collectionEnabled ? 'checking' : 'disabled') : 'signed-out';
      state.ready = true; emit();
      if (!user || !config.collectionEnabled) return;
      try {
        state.pending = queue(user.uid).length;
        const snap = await db.collection('hubUsers').doc(user.uid).get({ source: 'server' });
        if (!current(user.uid, token)) return;
        state.consented = snap.exists && snap.data().consentVersion >= config.consentVersion;
        state.status = state.consented ? 'connected' : 'needs-consent';
        emit(); void flush();
      } catch (error) {
        if (current(user.uid, token)) { state.status = 'error'; state.error = '無法確認紀錄設定，請連線後重試。'; emit(); }
      }
    }
    const ready = (async () => {
      if (preview) { state.ready = true; state.status = 'preview'; emit(); return; }
      if (!firebase || !options.firebaseConfig) throw new Error('無法載入登入服務。');
      if (!firebase.apps.length) firebase.initializeApp(options.firebaseConfig);
      if (options.appCheckKey) {
        const Provider = firebase.appCheck.ReCaptchaEnterpriseProvider;
        firebase.appCheck().activate(new Provider(options.appCheckKey), true);
      }
      auth = firebase.auth(); db = firebase.firestore();
      await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
      // Resolve only after Firebase has restored the real account, never a cached display name.
      await new Promise(resolve => {
        let first = true;
        auth.onAuthStateChanged(user => { void changed(user); if (first) { first = false; resolve(); } });
      });
    })().catch(error => { state.ready = true; state.status = 'error'; state.error = '登入服務載入失敗，請重新整理。'; emit(); });
    // Synchronous durability lets a pagehide handler persist the final samples before navigation.
    function enqueue(tool, kind, runId, payload) {
      if (preview || !config.collectionEnabled) return { saved: false, reason: 'disabled' };
      if (!state.user || !state.consented) throw new Error('請先登入並確認紀錄說明。');
      if (!tools.has(tool) || !kinds.has(kind) || !/^[a-zA-Z0-9_-]{1,80}$/.test(runId)) throw new Error('紀錄格式不正確。');
      const json = JSON.stringify(payload);
      if (!json || new TextEncoder().encode(json).length > 65536) throw new Error('單筆紀錄過大，請先匯出。');
      const uid = state.user.uid;
      const item = { id: options.randomUUID(), uid, tool, kind, runId, payload: json, clientAt: Date.now(), schemaVersion: 1, consentVersion: config.consentVersion };
      const existing = queue(uid);
      if (existing.length >= 500 || JSON.stringify(existing).length + JSON.stringify(item).length > 2 * 1024 * 1024) throw new Error('紀錄暫存已滿，請先連線同步或匯出。');
      storage.setItem(key(uid,item.id),JSON.stringify(item));
      pending(uid);
      void flush(); return { saved: true };
    }
    return {
      ready,
      subscribe(fn) { listeners.add(fn); fn({ ...state }); return () => listeners.delete(fn); },
      getState() { return { ...state }; },
      async signIn() {
        await ready;
        if (!auth) throw new Error('本機預覽不會連線正式帳號。');
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        try { await auth.signInWithPopup(provider); }
        catch (error) {
          if (error.code === 'auth/popup-blocked') throw new Error('請允許此網站開啟登入彈出視窗，再點一次 Google 登入。');
          if (error.code === 'auth/operation-not-supported-in-this-environment') throw new Error('此瀏覽器無法開啟 Google 登入，請改用 Chrome 或 Safari。');
          throw error;
        }
      },
      async signOut() {
        await ready;
        const uid = state.user && state.user.uid;
        if (auth) await auth.signOut();
        // Clear TOEFU's startup display cache on shared devices, as its own sign-out does.
        try {
          ['toeflThreads.lastUid', 'toeflThreads.lastUser', ...(uid ? ['toeflThreads.cloud.' + uid] : [])].forEach(k => storage.removeItem(k));
        } catch (error) { /* Firebase sign-out still succeeds when browser storage is blocked. */ }
      },
      async consent() {
        await ready;
        if (!state.user || !config.collectionEnabled) throw new Error('目前無法啟用紀錄。');
        const uid = state.user.uid, token = epoch;
        await db.collection('hubUsers').doc(uid).set({ consentVersion: config.consentVersion, consentedAt: firebase.firestore.FieldValue.serverTimestamp() });
        if (!current(uid, token)) return;
        state.consented = true; state.status = 'connected'; emit(); void flush();
      },
      enqueue,
      async record(tool, kind, runId, payload) { return enqueue(tool,kind,runId,payload); },
      async requestHeaders() {
        await ready;
        if (!auth || !auth.currentUser || !state.consented) throw new Error('請先登入並確認紀錄說明。');
        const uid=auth.currentUser.uid, token=epoch;
        const [idToken, appCheck]=await Promise.all([auth.currentUser.getIdToken(),firebase.appCheck().getToken()]);
        if (!current(uid,token)) throw new Error('帳號已變更，請重新開始。');
        return { Authorization:'Bearer '+idToken, 'X-Firebase-AppCheck':appCheck.token };
      },
      async retry() { await ready; if (auth) await changed(auth.currentUser); },
      exportPending() { return state.user ? queue(state.user.uid) : []; },
      flush
    };
  }
  root.createHubAccount = createHubAccount;
  if (typeof module !== 'undefined') module.exports = { createHubAccount };
})(typeof window === 'undefined' ? globalThis : window);
