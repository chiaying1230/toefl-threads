/* Owner page: shows adminStats/latest (totals only, see scripts/quiz/owner-stats.js).
   firestore.rules decides who may read it; this page only asks. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const NAMES = { toefu: 'TOEFU', pr97: '資優？績優！', readplus: 'READ+', 'where-they-sit': '他們坐在哪裡？', zhuyin: '注音碰！2', quickdo: 'QuickDo', kj: 'KJ 島嶼', caption: '即時字幕' };
  const num = n => Number(n || 0).toLocaleString('zh-Hant-TW');
  const short = day => day.slice(5).replace('-', '/');
  function add(root, tag, text, cls) { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (cls) el.className = cls; root.append(el); return el; }
  function change(now, before) { const d = now - before; return d === 0 ? '和前一週一樣' : '比前一週' + (d > 0 ? '多 ' : '少 ') + num(Math.abs(d)); }
  function row(body, cells) { const tr = add(body, 'tr'); cells.forEach((c, i) => { const el = add(tr, i ? 'td' : 'th', c); if (!i) el.scope = 'row'; }); }

  function draw(s, updated) {
    ['cards', 'daily', 'tools', 'content'].forEach(id => $(id).replaceChildren());
    $('range').textContent = short(s.from) + ' 到 ' + short(s.to) + '（更新於 ' + updated.toLocaleString('zh-Hant-TW', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + '）';
    const old = Date.now() - updated.getTime() > 2 * 86400000;
    $('stale').hidden = !old; $('stale').textContent = old ? '這份數字超過兩天沒更新，每日統計可能停了。' : '';
    $('partial').hidden = !s.use.partial;
    [['本週使用工具的人', s.use.week, change(s.use.week, s.use.prev)], ['註冊帳號', s.accounts.total, '本週新增 ' + num(s.accounts.newWeek) + '，前一週 ' + num(s.accounts.newPrev)],
      ['本週做完的單字測驗', s.quiz.week, change(s.quiz.week, s.quiz.prev)], ['本週新檢舉', s.content.reports.week, s.content.reports.week ? '請到 Firebase 主控台查看' : '目前沒有要處理的']]
      .forEach(([label, value, note]) => { const box = add($('cards'), 'div'); add(box, 'dt', label); add(box, 'dd', num(value), 'big'); add(box, 'dd', note); });
    const top = Math.max(1, ...s.use.daily.map(d => d.people));
    s.use.daily.forEach(d => { const col = add($('daily'), 'div'); add(col, 'b', num(d.people)); add(col, 'i').style.height = Math.round(d.people / top * 120) + 'px'; add(col, 'span', short(d.day)); });
    [...s.use.list].sort((a, b) => b.people - a.people || b.events - a.events).forEach(r => row($('tools'), [NAMES[r.tool] || r.tool, num(r.people), num(r.prev), num(r.returning), num(r.events)]));
    [['貼文', s.content.posts], ['留言', s.content.comments], ['檢舉', s.content.reports], ['單字測驗', s.quiz]].forEach(([label, c]) => row($('content'), [label, num(c.week), num(c.prev), num(c.total)]));
    $('gate').hidden = true; $('report').hidden = false;
  }
  function gate(text, canSignIn, signedIn) {
    $('report').hidden = true; $('gate').hidden = false; $('status').textContent = text; $('signin').hidden = !canSignIn; $('signout').hidden = !signedIn;
    ['cards', 'daily', 'tools', 'content'].forEach(id => $(id).replaceChildren());
  }

  if (!window.FIREBASE_CONFIG) {   // firebase-config.js turns Firebase off on localhost
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return gate('目前無法連線，請稍後再試。', false, false);
    $('demo').hidden = false;
    const day = i => new Date(Date.UTC(2026, 11, 5 + i)).toISOString().slice(0, 10);
    return draw({ from: day(7), to: day(13), accounts: { total: 1284, newWeek: 46, newPrev: 31 }, quiz: { total: 5210, week: 312, prev: 340 },
      content: { posts: { total: 420, week: 18, prev: 12 }, comments: { total: 903, week: 41, prev: 41 }, reports: { total: 3, week: 1, prev: 0 } },
      use: { partial: false, week: 87, prev: 64, daily: [9, 12, 8, 14, 11, 16, 13, 15, 19, 14, 22, 18, 27, 31].map((people, i) => ({ day: day(i), people })),
        list: [['toefu', 34, 28, 12, 96], ['pr97', 41, 22, 6, 530], ['readplus', 17, 19, 5, 1204], ['where-they-sit', 12, 9, 1, 210], ['zhuyin', 25, 14, 8, 640], ['quickdo', 6, 6, 4, 88], ['kj', 0, 5, 0, 0], ['caption', 3, 2, 1, 12]]
          .map(([tool, people, prev, returning, events]) => ({ tool, people, prev, returning, events })) } }, new Date());
  }
  if (!window.firebase) return gate('登入服務載入失敗，請重新整理。', false, false);
  firebase.initializeApp(window.FIREBASE_CONFIG);
  if (window.FIREBASE_APPCHECK_KEY) firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(window.FIREBASE_APPCHECK_KEY), true);
  const auth = firebase.auth(), db = firebase.firestore();
  let turn = 0;
  auth.onAuthStateChanged(async user => {
    const mine = ++turn;
    if (!user) return gate('請用站長的 Google 帳號登入。', true, false);
    gate('正在讀取統計…', false, true);
    try {
      const token = await user.getIdTokenResult(true);   // fresh, so a role given a moment ago counts
      if (mine !== turn) return;
      if (token.claims.hubAdmin !== true) return gate('這個帳號沒有站長權限。請登出後改用站長帳號。', false, true);
      const snap = await db.doc('adminStats/latest').get({ source: 'server' });
      if (mine !== turn) return;
      if (!snap.exists) return gate('還沒有統計資料，第一次每日統計跑完後就會出現。', false, true);
      draw(snap.data(), snap.data().updatedAt.toDate());
    } catch (error) {
      console.error(error);
      if (mine === turn) gate(error.code === 'permission-denied' ? '資料庫還沒開放站長讀取，請確認新的規則已發布。' : '讀取失敗，請重新整理再試。', false, true);
    }
  });
  $('signin').onclick = async () => {
    const provider = new firebase.auth.GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' });
    try { await auth.signInWithPopup(provider); }
    catch (error) { if (error.code !== 'auth/popup-closed-by-user' && error.code !== 'auth/cancelled-popup-request') $('status').textContent = error.code === 'auth/popup-blocked' ? '請允許彈出視窗，再按一次登入。' : '登入沒有完成，請再試一次。'; }
  };
  $('signout').onclick = () => auth.signOut();
})();
