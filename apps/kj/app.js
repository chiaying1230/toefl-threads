const localStorage=(()=>{const s=window.localStorage;return {getItem:k=>s.getItem(HubTools.storageKey(k)),setItem:(k,v)=>s.setItem(HubTools.storageKey(k),v),removeItem:k=>s.removeItem(HubTools.storageKey(k))};})();
const sessionStorage=(()=>{const s=window.sessionStorage;return {getItem:k=>s.getItem(HubTools.storageKey(k)),setItem:(k,v)=>s.setItem(HubTools.storageKey(k),v),removeItem:k=>s.removeItem(HubTools.storageKey(k))};})();
let activityCode=new URLSearchParams(location.search).get('code')||'';
const $ = (s, root = document) => root.querySelector(s);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const uid = () => globalThis.crypto?.randomUUID?.() || `g-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const phaseNames = { lobby:'等待開始', ideation:'個人發想', sorting:'靜默分群', discussion:'小組討論', completed:'成果完成' };
const levels = { high:'高分歧', medium:'中度分歧', low:'高共識', insufficient:'待比較' };
let session = null, state = null, streamController = null, retryTimer = null, busy = false;
const ui = { page:'home', lobby:null, activity:null, joinGroupId:null, selectedGroup:null, tab:'shared', filter:'all', ideaDraft:[], ideaText:'', ideaEdit:null, islandDrafts:{}, narrative:null, narrativeBase:null, narrativeDirty:false, connected:false, signature:null };
const button = (label, action, cls = '', attrs = '') => `<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const note = (text, cls = '') => `<div class="notice ${cls}">${text}</div>`;
function savedSessions() { try { return JSON.parse(localStorage.getItem('kj-sessions') || '[]'); } catch { return []; } }
function remember(value) {
  session = value; sessionStorage.setItem('kj-active', JSON.stringify(value));
  localStorage.setItem('kj-sessions', JSON.stringify([value, ...savedSessions().filter(s => s.token !== value.token)].slice(0, 24)));
}
function notify(message, error = false) {
  const toast = $('#toast'); toast.textContent = message; toast.className = `toast show ${error ? 'error' : ''}`;
  clearTimeout(notify.timer); notify.timer = setTimeout(() => toast.classList.remove('show'), 6000);
}
async function api(path, data, credentials = session) {
  if(HubAccount.getState().status==='preview'){if(path.startsWith('/api/activity'))return null;throw Error('本機僅預覽介面，請到正式站登入後建立課堂。');}
  HubTools.assert();const res=await fetch(HUB_CONFIG.sharedApiBase+path.replace('/api/','/api/kj/'),{method:data?'POST':'GET',headers:{'Content-Type':'application/json',...await HubAccount.requestHeaders()},...(data?{body:JSON.stringify(data)}:{})});
  const result = await res.json();
  if (!res.ok) { const error = new Error(result.error || '連線失敗，請重試。'); error.status = res.status; throw error; }
  return result;
}
async function action(name, data = {}) {
  if (busy) return false;
  busy = true;
  syncBusy();
  try {
    const result = await api('/api/action', { code:session.code, action:name, data });
    HubTools.emit('action',{code:session.code,action:name,data});accept(result); return true;
  } catch (error) {
    if (error.status === 409) try { accept(await api(`/api/state?code=${session.code}`)); } catch {}
    notify(error.message, true); return false;
  } finally { busy = false; syncBusy(); }
}
function syncBusy() {
  document.body.classList.toggle('busy',busy);
  document.querySelectorAll('#app button, #app select').forEach(el=>{
    if(busy&&!el.disabled){el.dataset.busyDisabled='true';el.disabled=true;}
    else if(!busy&&el.dataset.busyDisabled){delete el.dataset.busyDisabled;el.disabled=false;}
  });
}
function narrativeKey() { return state?.me ? `kj-narrative:${state.code}:${state.me.id}` : null; }
function storeNarrative() {
  const key=narrativeKey();if(!key)return;
  if(ui.narrativeDirty)localStorage.setItem(key,JSON.stringify({text:ui.narrative,base:ui.narrativeBase}));
  else localStorage.removeItem(key);
}
function restoreNarrative() {
  try { const draft=JSON.parse(localStorage.getItem(narrativeKey()));if(draft&&typeof draft.text==='string'){ui.narrative=draft.text;ui.narrativeBase=draft.base;ui.narrativeDirty=true;} }catch{}
}
function accept(next) {
  if (state && state.code === next.code && next.revision <= state.revision) return;
  state = next;
  const signature = `${next.code}:${next.me?.id || 'host'}:${next.group?.phase || next.phase}`;
  if (ui.signature !== signature) {
    ui.signature = signature; ui.tab = 'shared'; ui.filter = 'all'; ui.islandDrafts = {}; ui.ideaText = ''; ui.ideaEdit = null;
    ui.ideaDraft = structuredClone(next.me?.ideas || []);
    ui.narrative = next.group?.shared?.narrative || ''; ui.narrativeBase = ui.narrative; ui.narrativeDirty = false;
    if(next.group?.shared)restoreNarrative();
  }
  if (!ui.narrativeDirty && next.group?.shared) { ui.narrative = next.group.shared.narrative; ui.narrativeBase = ui.narrative; }
  if(!drag?.active)render();
}
async function enter(value) {
  activityCode=value.code;HubTools.emit('start',{code:value.code,role:value.role});
  disconnect(); clearTimeout(nameTimer); remember(value); state = null; ui.signature = null;
  try { accept(await api(`/api/state?code=${value.code}`)); remember({...value,title:state.title,groupName:state.group?.name}); connect(); }
  catch (error) { notify(error.message, true); session = null; sessionStorage.removeItem('kj-active'); render(); }
}
function disconnect() { clearTimeout(retryTimer); streamController?.abort(); streamController = null; ui.connected = false; }
async function connect(){
 const credentials=session;if(!credentials)return;
 try{const next=await api(`/api/state?code=${credentials.code}`);if(session!==credentials)return;accept(next);ui.connected=true;}
 catch(error){ui.connected=false;if(error.status===401||error.status===403){notify(error.message,true);return;}}
 updateConnection();if(session===credentials)retryTimer=setTimeout(connect,4000);
}
function updateConnection() {
  const el = $('#connection'); if (el) { el.className = `connection ${ui.connected ? '' : 'offline'}`; el.textContent = ui.connected ? '即時同步中' : '重新連線中 · 請暫候'; }
}
function header() {
  return `<header class="topbar"><a class="brand" href="index.html" data-action="home"><span class="brand-mark" aria-hidden="true">▱</span><span>KJ 島嶼<span class="brand-sub">想法在這裡，相遇。</span></span></a><div class="header-right">${state ? `<span id="connection" class="connection ${ui.connected ? '' : 'offline'}">${ui.connected ? '即時同步中' : '連線中'}</span><span class="role-label">${state.role === 'host' ? '主持人' : esc(state.me.nickname)}</span>${button('離開畫面','home','text-btn')}` : '<span class="edition">課堂討論工具 / MVP</span>'}</div></header>`;
}
function home() {
  const saved=savedSessions(),activity=ui.activity;
  const groups=activity?`<div class="active-topic"><small>${esc(activity.title)}</small><p>${esc(activity.question)}</p></div><div class="fixed-group-grid">${activity.groups.map(g=>button(`<strong>${esc(g.name)}</strong><span>${g.count} / 8 人 ${activity.phase==='lobby'?'↗':'· 名單已鎖定'}</span>`,'joinGroup','fixed-group-btn',`data-id="${esc(g.id)}" ${activity.phase!=='lobby'||g.count>=8?'disabled':''}`)).join('')}</div>`:'<form id="room-code-form"><label>活動代碼<input name="code" aria-label="活動代碼" maxlength="6" required></label><button type="submit" class="primary">尋找活動</button></form>';
  return `<main id="main" class="landing wrap"><section class="hero"><div class="hero-copy"><p class="eyebrow"><span></span> A LITTLE SPACE FOR BIG IDEAS</p><h1>從各自的想法，<br>到<span class="serif">共同的理解。</span></h1><p class="lead">先獨立思考，再一起看見差異。<br>用一張張便利貼，慢慢拼出你們的觀點。</p><div class="hero-pills"><span>01 自己想</span><i>→</i><span>02 看差異</span><i>→</i><span>03 說故事</span></div></div><div class="hero-art" aria-label="便利貼匯集成島嶼的插畫"><div class="orbit orbit-a"></div><div class="orbit orbit-b"></div><div class="art-note n1"><small>一個想法</small>讓每個人<br>都有思考的空間<span>↗</span></div><div class="art-note n2"><small>另一種視角</small>差異，是討論<br>開始的地方。</div><div class="art-note n3">一起發現<br><strong>想法之間的連結</strong><span>〰</span></div><div class="art-label">YOUR IDEAS, CONNECTED.</div></div></section><div class="entry-grid"><section class="entry-card student-entry"><span class="step-no">FOR STUDENTS</span><h2>找到你的組別。</h2><p>直接選組別、填暱稱，就能加入這次討論。</p>${groups}</section><section class="entry-card"><span class="step-no">FOR FACILITATORS</span><h2>讓討論開始</h2><p>設定一道好問題，給每個想法被聽見的機會。</p>${button('建立新活動 <span>＋</span>','createPage','secondary wide')}<p class="fixed-entry-note">組別固定顯示為「第 1 組、第 2 組……」，<br>請分享活動代碼給參與的學生。</p></section></div>${saved.length?`<section class="recent"><h3>回到之前的活動 <small>此瀏覽器已儲存的身分</small></h3><div class="session-list">${saved.map((v,i)=>button(`${esc(v.title||'課堂活動')} <span>${v.role==='host'?'主持人':`${esc(v.groupName||'')} · ${esc(v.nickname||'學生')}`}</span> ↗`,'resume','session-chip',`data-index="${i}"`)).join('')}</div></section>`:''}<footer><span>獨立思考 → 共同理解</span><span>無 AI 分類・保留個人原始版本</span></footer></main>`;
}
async function loadActivity() {
  try { const next=await api('/api/activity?code='+encodeURIComponent(activityCode),null,null);const changed=JSON.stringify(next)!==JSON.stringify(ui.activity);ui.activity=next;if(changed&&!state&&ui.page==='home')render(); }
  catch(error){if(!state&&ui.page==='home')notify(error.message,true);}
}
function createPage() {
  return `<main id="main" class="narrow"><p class="eyebrow">START A CONVERSATION</p><h1>給大家一個好問題。</h1><p class="muted">設定題目與組數，學生直接選固定組別加入；到齊後再開始。</p><form id="create-form" class="panel form-stack"><label>活動名稱<input name="title" maxlength="60" value="今天的 KJ 小組討論" required></label><label>這次想一起探索的問題<textarea name="question" rows="3" maxlength="300" placeholder="例如：我們可以如何讓校園生活更友善？" required></textarea></label><label>小組數量<select name="groupCount">${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${i===3?'selected':''}>${i+1} 組</option>`).join('')}</select></label>${note('每組最多 8 人；每人至少 5 張、最多 24 張卡片。開始後會鎖定名單，請先確認學生到齊。')}<button class="primary wide" type="submit">建立活動 ↗</button></form>${button('← 回到首頁','home','text-btn')}</main>`;
}
function joinPage() {
  const lobby=ui.lobby,group=lobby.groups.find(g=>g.id===ui.joinGroupId)||lobby.groups[0];
  return `<main id="main" class="narrow"><p class="eyebrow">JOIN THE ISLAND</p><h1>歡迎來到 ${esc(group.name)}。</h1><div class="room-heading"><span class="code-tag">${esc(group.name)}</span><h2>${esc(lobby.title)}</h2></div><form id="join-form" class="panel form-stack"><input type="hidden" name="groupId" value="${group.id}"><label>你的暱稱<input name="nickname" maxlength="24" placeholder="讓組員知道你是誰" autocomplete="nickname" required></label>${note(`你將加入「${esc(group.name)}」。開始前若選錯組別，可請主持人移出後重新加入。`)}${lobby.phase!=='lobby'?note('活動已開始，名單已鎖定。請聯絡主持人。','warning'):''}<button type="submit" class="primary wide" ${lobby.phase!=='lobby'?'disabled':''}>加入 ${esc(group.name)} ↗</button></form>${button('← 重新選擇組別','home','text-btn')}</main>`;
}
function progress(phase) {
  const phases = ['ideation','sorting','discussion','completed']; const index = phases.indexOf(phase);
  return `<nav class="phase-stepper" aria-label="活動階段">${phases.map((p,i)=>`<div class="phase-step ${i===index?'active':i<index?'done':''}"><span>${i<index?'✓':String(i+1).padStart(2,'0')}</span><b>${['個人發想','靜默分群','小組討論','敘述成果'][i]}</b></div>`).join('')}</nav>`;
}
function memberChips(group, field) {
  return `<div class="member-list">${group.members.map(m=>`<span class="member ${m[field]?'is-done':''}"><i>${esc(m.nickname.slice(0,1))}</i>${esc(m.nickname)} ${m[field]?'✓':''}</span>`).join('')}</div>`;
}
function student() {
  const g = state.group, me = state.me;
  const top = `<div class="activity-heading"><div><p class="eyebrow">${esc(g.name)} <span>/ ${esc(state.title)}</span></p><h1>${esc(state.question)}</h1></div><span class="stage-badge">${phaseNames[g.phase]}</span></div>`;
  let content;
  if (g.phase === 'lobby') content = `<section class="panel waiting"><div class="waiting-symbol">◌</div><h2>你已抵達 ${esc(g.name)}。</h2><p>主持人確認名單後，活動就會開始。<br>每個想法，都先從你自己出發。</p>${memberChips(g,'ideaSubmitted')}<p class="small muted">請保持此頁面開啟；重新整理可接續原身分。</p></section>`;
  else if (g.phase === 'ideation') content = me.ideaSubmitted ? waiting(g,'ideaSubmitted','想法已送出。','等全組都完成，才會公開合併後的卡片。') : ideation();
  else if (g.phase === 'sorting') content = me.sortSubmitted ? waiting(g,'sortSubmitted','你的島嶼，已經保存。','等全員完成後，一起從差異開始討論。') : `<section class="workspace-heading"><div><h2>用你的直覺，讓想法靠近。</h2><p>先不要討論，也不必取一樣的群名。沒有夥伴的卡片可以留作「一匹狼」。</p></div>${button('完成個人分群 ✓','submitSort','primary')}</section>${boardEditor(me.board,g.cards,{mode:'personal'})}${note('個人分群會自動儲存；送出後鎖定。全組完成前，任何人都看不到其他人的分類。')}`;
  else content = discussion();
  return `<main id="main" class="wrap activity">${top}${progress(g.phase)}${content}</main>`;
}
function waiting(g, field, title, description) {
  const done = g.members.filter(m=>m[field]).length;
  return `<section class="panel waiting"><div class="waiting-symbol">✓</div><p class="eyebrow">${done} / ${g.members.length} 已完成</p><h2>${title}</h2><p>${description}</p>${memberChips(g,field)}${field==='sortSubmitted' ? `${button('查看我的原始分群','archiveDialog','secondary')}` : `<div class="mini-notes">${state.me.ideas.map(c=>`<span>${esc(c.text)}</span>`).join('')}</div>`}</section>`;
}
function ideation() {
  return `<section class="workspace-heading"><div><p class="eyebrow">THINK ON YOUR OWN</p><h2>一張卡片，一個想法。</h2><p>先自由寫下來，不用急著分類。送出前只有你看得見。</p></div><div class="count-badge"><strong>${ui.ideaDraft.length}</strong> / 至少 5 張</div></section><form id="idea-form" class="idea-composer"><label class="sr-only" for="idea-text">一個想法</label><textarea id="idea-text" name="text" maxlength="200" rows="2" placeholder="我想到……" required>${esc(ui.ideaText)}</textarea><div><span class="small muted">最多 200 字 · Ctrl / ⌘ + Enter 新增</span><button class="primary" type="submit">${ui.ideaEdit ? '儲存修改' : '＋ 新增卡片'}</button></div></form><div class="idea-grid">${ui.ideaDraft.map((c,i)=>`<article class="sticky"><span class="card-number">IDEA ${String(i+1).padStart(2,'0')}</span><p>${esc(c.text)}</p><div class="card-actions">${button('編輯','editIdea','text-btn',`data-id="${esc(c.id)}" aria-label="編輯第 ${i+1} 張卡片"`)}${button('移除','deleteIdea','text-btn',`data-id="${esc(c.id)}" aria-label="移除第 ${i+1} 張卡片"`)}</div></article>`).join('')}${ui.ideaDraft.length===0 ? '<div class="empty-idea"><span>＋</span>讓第一個想法落在這裡。</div>' : ''}</div><div class="bottom-bar"><span><b>${ui.ideaDraft.length >= 5 ? '可以送出了。' : `再寫 ${5-ui.ideaDraft.length} 張，就能送出。`}</b><small>草稿保存在此瀏覽器；送出後鎖定。</small></span>${button('送出我的想法 →','submitIdeas','primary', ui.ideaDraft.length<5?'disabled':'')}</div>`;
}
function boardEditor(board, cards, { mode = 'shared', readonly = false, comparison = [] } = {}) {
  const islands = [{ id:'wolf', name:'一匹狼', wolf:true }, ...board.groups.map(g=>({...g,name:readonly?g.name:(ui.islandDrafts[g.id]?.text??g.name)}))];
  const levelById = new Map(comparison.map(c=>[c.cardId,c.level]));
  return `<section class="board-section" data-mode="${esc(mode)}"><div class="board-toolbar"><span>◌ ${cards.length} 張卡片 <span class="muted">/</span> ${board.groups.length} 座島嶼</span>${readonly ? '<span class="small muted">唯讀檢視</span>' : button('＋ 新增島嶼','addIsland','secondary',`data-mode="${esc(mode)}"`)}</div>${!readonly?'<p class="board-help">拖住卡片左上角的 <b>⠿</b> 移動；也可用每張卡下方的「移到」選單。手機可上下捲動頁面。</p>':''}<div class="island-board">${islands.map((island,index)=>{
    const list = cards.filter(c=>(board.assignments[c.id] || 'wolf')===island.id);
    return `<section class="island ${island.wolf?'wolf':''}" data-island="${esc(island.id)}" data-mode="${esc(mode)}"><div class="island-heading"><div><span class="island-index">${island.wolf?'◌':String(index).padStart(2,'0')}</span>${readonly || island.wolf ? `<h3>${esc(island.name || '未命名島嶼')}</h3>` : `<label class="sr-only" for="island-${esc(island.id)}">島嶼名稱</label><input id="island-${esc(island.id)}" class="island-name" data-island-name="${esc(island.id)}" data-mode="${esc(mode)}" maxlength="60" value="${esc(island.name)}" placeholder="為島嶼命名…">`}</div><span class="island-count">${list.length}</span>${!readonly&&!island.wolf?button('×','deleteIsland','icon-btn',`data-id="${esc(island.id)}" data-mode="${esc(mode)}" aria-label="刪除 ${esc(island.name || '未命名島嶼')}，卡片移回一匹狼"`):''}</div><div class="island-cards">${list.map(c=>`<article class="board-card ${levelById.get(c.id)==='high'?'has-conflict':''}" data-card="${esc(c.id)}"><div class="card-top">${readonly?'':`<button class="drag-handle" aria-label="拖曳卡片：${esc(c.text.slice(0,20))}" title="拖住移動">⠿</button>`}<span>${levelById.has(c.id)?`<span class="dot ${levelById.get(c.id)}"></span>${levels[levelById.get(c.id)]}`:'一念一卡'}</span></div><p>${esc(c.text)}</p>${readonly?'':`<label class="move-label">移到<select aria-label="移動卡片：${esc(c.text.slice(0,20))}" data-move="${esc(c.id)}" data-mode="${esc(mode)}">${islands.map(g=>`<option value="${esc(g.id)}" ${g.id===island.id?'selected':''}>${esc(g.name || '未命名島嶼')}</option>`).join('')}</select></label>`}</article>`).join('')}${list.length?'':`<div class="drop-empty">${island.wolf?'暫時沒有一匹狼':'把彼此靠近的想法放在這裡'}</div>`}</div></section>`;
  }).join('')}</div></section>`;
}
function comparisonPanel(g) {
  const list = g.comparison || [], high = list.filter(c=>c.level==='high').length;
  const cards = new Map(g.cards.map(c=>[c.id,c]));
  const filtered = ui.filter === 'all' ? list : list.filter(c=>c.level===ui.filter);
  return `<section class="comparison"><div class="workspace-heading"><div><p class="eyebrow">DIFFERENCES ARE A STARTING POINT</p><h2>先聊聊，我們看法不同的地方。</h2><p>${high} 張高分歧卡片，值得先聽聽彼此怎麼想。</p></div></div><div class="filter-row" aria-label="分歧篩選">${['all','high','medium','low','insufficient'].filter(l=>l==='all'||list.some(c=>c.level===l)).map(l=>button(`${l==='all'?'全部卡片':levels[l]} <span>${l==='all'?list.length:list.filter(c=>c.level===l).length}</span>`,'filter',`filter ${ui.filter===l?'active':''}`,`data-value="${l}" aria-pressed="${ui.filter===l}"`)).join('')}</div><div class="comparison-list">${filtered.map((c,i)=>`<details class="comparison-card" data-card-detail="${esc(c.cardId)}"><summary><span class="comparison-rank">${String(i+1).padStart(2,'0')}</span><span class="comparison-body"><b>${esc(cards.get(c.cardId)?.text)}</b><small>${c.participants} 人呈現 ${c.patterns} 種同群配置 · ${c.evidence.filter(e=>e.wolf).length} 人保留為一匹狼</small></span><span class="level-pill ${c.level}">${levels[c.level]}</span><span class="expand">＋</span></summary><div class="evidence"><p>每個人把這張卡，和哪些卡放在一起？</p>${c.evidence.map(e=>`<div class="evidence-row"><strong>${esc(e.nickname)}</strong><div><span>${esc(e.groupName)}</span><p>${e.peers.length ? e.peers.map(p=>esc(cards.get(p)?.text)).join(' ／ ') : (e.wolf?'保留為一匹狼':'此島嶼只有這張卡')}</p></div></div>`).join('')}</div></details>`).join('') || '<div class="panel muted">這個分類目前沒有卡片。</div>'}</div><details class="method-note"><summary>分歧怎麼比較？</summary><p>群名與群編號不能直接相比，因此系統比較每張卡的「同群夥伴集合」。不同的集合算一種配置；兩人集合的 Jaccard 距離取平均，≤ 0.2 為高共識，≥ 0.6 為高分歧，其餘為中度分歧。這是討論提示，沒有標準答案。</p><p>一匹狼和單卡島嶼的夥伴集合都是空集合，配置視為相同；一匹狼人數另列。只有 1 人時顯示「待比較」。這裡的「3 種配置」不表示能把不同人的島嶼直接對應成 3 群。</p></details></section>`;
}
function narrativeEditor(g, readonly = false) {
  return `<section class="narrative panel"><div><p class="eyebrow">TELL THE STORY TOGETHER</p><h2>這些想法，告訴了我們什麼？</h2><p class="muted">用你們自己的話，留下共同理解。</p></div><div class="prompts"><span>看見什麼結構？</span><span>哪些群之間有關係？</span><span>整體告訴我們什麼？</span></div>${readonly ? `<p class="narrative-result">${esc(g.shared.narrative || '小組還在醞釀敘述。')}</p>` : `<label class="sr-only" for="narrative">小組整體敘述</label><textarea id="narrative" rows="7" maxlength="4000" placeholder="從分類中，我們看見……">${esc(ui.narrative)}</textarea><div class="narrative-actions"><span class="small muted">${ui.narrativeDirty ? '有尚未儲存的敘述' : '已同步的敘述'} · 由小組共同撰寫</span>${button('儲存敘述','saveNarrative','secondary')}${button('完成小組成果 ✓','finish','primary')}</div>`}</section>`;
}
function discussion() {
  const g = state.group, completed = g.phase==='completed';
  return `<div class="discussion-intro">${note(completed ? '✓ 小組成果已完成。原始個人版本仍完整保留。' : '全員已完成靜默分群。現在可以開始討論！共同版從空白開始，由小組一起決定。')}${completed ? button('重新開啟編輯','reopen','secondary') : ''}</div>${completed&&ui.narrativeDirty?note('你的未儲存敘述草稿仍保留在此瀏覽器。重新開啟編輯後，可以繼續處理。','warning'):''}<div class="tabs" role="tablist">${[['shared','小組共同版'],['differences','分歧線索'],['original','我的原始版']].map(([key,label])=>button(label,'tab',`tab ${ui.tab===key?'active':''}`,`role="tab" aria-selected="${ui.tab===key}" data-value="${key}"`)).join('')}</div>${ui.tab==='differences' ? comparisonPanel(g) : ui.tab==='original' ? `${note('這是你送出時的個人分群快照，只供檢視。小組共同版的編輯不會覆蓋這個版本。')}${boardEditor(state.me.board,g.cards,{readonly:true})}` : `${!completed?'<div class="workspace-heading"><div><h2>一起拼出，屬於這組的島嶼。</h2><p>先從「分歧線索」開始，再建立共同分群、命名，寫下整體敘述。</p></div></div>':''}${boardEditor(g.shared,g.cards,{readonly:completed,comparison:g.comparison})}${narrativeEditor(g,completed)}`}`;
}
function host() {
  if(state)activityCode=state.code;
  const groups = state.groups, selected = groups.find(g=>g.id===ui.selectedGroup);
  const active = groups.filter(g=>g.members.length), total = active.reduce((a,g)=>a+g.members.length,0);
  const done = active.filter(g=>g.phase==='completed').length;
  return `<main id="main" class="wrap activity"><div class="activity-heading"><div><p class="eyebrow">FACILITATOR’S DESK <span>/ 主持人看板</span></p><h1>${esc(state.question)}</h1><p class="muted">${esc(state.title)}</p></div><div class="room-code-box"><span>學生直接選固定組別加入</span><strong class="fixed-entry-title">第 1 組、第 2 組…</strong>${button('複製加入連結 ↗','copyLink','text-btn')}</div></div><section class="dashboard-stats"><div><span>參與學生</span><strong>${total}<small> 人</small></strong></div><div><span>參與小組</span><strong>${active.length}<small> / ${groups.length} 組</small></strong></div><div><span>完成成果</span><strong>${done}<small> 組</small></strong></div><div><span>活動狀態</span><strong class="stat-word">${state.phase==='lobby'?'等待集合':active.length&&done===active.length?'全組完成':'探索進行中'}</strong></div></section><div class="dashboard-toolbar"><div class="view-switch">${button('全班總覽','selectGroup',!selected?'active':'', 'data-id=""')}<label class="sr-only" for="group-switch">切換單組</label><select id="group-switch"><option value="">選擇單組</option>${groups.map(g=>`<option value="${esc(g.id)}" ${selected?.id===g.id?'selected':''}>${esc(g.name)}</option>`).join('')}</select></div><div class="toolbar-actions">${state.phase==='lobby'?button('全員到齊，開始發想 →','start','primary',total?'':'disabled'):button('匯出完整成果 ↓','export','secondary',active.some(g=>!['discussion','completed'].includes(g.phase))?'disabled title="全班完成個人分群後開放匯出"':'')}</div></div>${state.phase==='lobby'?note('將「加入連結」分享給學生；如果使用手機，請從同網路手機網址開啟主持人頁面再複製連結。學生直接點選固定組別加入，開始後名單會鎖定，空組不會阻擋其他組。'):''}${selected ? hostDetail(selected) : `<div class="group-grid">${groups.map(g=>groupCard(g)).join('')}</div>`}<footer><span>每 15 秒保持連線 · 更新即時推送</span><span>個人階段只顯示進度，討論階段才公開成果。</span></footer></main>`;
}
function groupCard(g) {
  const count = g.members.length, progressValue = g.phase==='completed'?100:g.phase==='discussion'?75:g.phase==='sorting'?35+Math.round(g.sortDone/(count||1)*30):g.phase==='ideation'?Math.round(g.ideaDone/(count||1)*30):0;
  return `<article class="group-card"><div class="group-card-top"><h2>${esc(g.name)}</h2><span class="stage-badge ${g.phase==='completed'?'complete':''}">${phaseNames[g.phase]}</span></div><p class="muted small">${count} 位成員 ${count?'· '+g.members.map(m=>esc(m.nickname)).join('、'):''}</p><div class="progress-track"><span class="progress-fill p${Math.round(progressValue/5)*5}"></span></div><div class="group-metrics"><span><b>${g.ideaDone}/${count}</b> 發想完成</span><span><b>${g.sortDone}/${count}</b> 分群完成</span></div><div class="group-result-stats"><span><b>${g.shared?.groups.length ?? '—'}</b> 島嶼</span><span><b>${g.comparison?.filter(c=>c.level==='high').length ?? '—'}</b> 高分歧卡</span><span><b>${g.cardCount || '—'}</b> 卡片</span></div>${g.shared?.narrative?`<p class="narrative-preview">「${esc(g.shared.narrative)}」</p>`:`<p class="muted small">${g.phase==='lobby'?'等待學生就位':g.phase==='ideation'?'想法正在各自萌芽':g.phase==='sorting'?'每個人都在獨立尋找連結':'等待小組寫下敘述'}</p>`}${button('查看這一組 ↗','selectGroup','text-btn group-open',`data-id="${esc(g.id)}"`)}</article>`;
}
function hostDetail(g) {
  return `<section class="host-detail"><div class="workspace-heading"><div><h2>${esc(g.name)} <span class="stage-badge">${phaseNames[g.phase]}</span></h2><p>${g.members.length} 位組員 · ${g.cardCount} 張合併卡片</p></div></div><div class="roster panel">${g.members.map(m=>`<div><span class="member"><i>${esc(m.nickname.slice(0,1))}</i>${esc(m.nickname)}</span><span class="small muted">發想 ${m.ideaSubmitted?'✓':'等待'} / 分群 ${m.sortSubmitted?'✓':'等待'}</span>${state.phase==='lobby'?button('移出','removeMember','text-btn',`data-id="${esc(m.id)}" data-name="${esc(m.nickname)}"`):''}</div>`).join('') || '<p class="muted">這組還沒有學生加入。</p>'}</div>${g.shared?`${boardEditor(g.shared,g.cards,{readonly:true,comparison:g.comparison})}${narrativeEditor(g,true)}${comparisonPanel(g)}`:note('等這組全員完成靜默分群後，這裡會顯示分歧線索、共同版與敘述。')}</section>`;
}
function render() {
  // Preserve keyboard focus/caret across server-pushed progress updates.
  const openDetails=[...document.querySelectorAll('details[open][data-card-detail]')].map(el=>el.dataset.cardDetail);
  const focused = document.activeElement, focusId = focused?.id, focusName = focused?.dataset?.islandName;
  const selection = typeof focused?.selectionStart === 'number' ? [focused.selectionStart,focused.selectionEnd] : null;
  const focusedValue = focused?.value;
  $('#app').innerHTML = header() + (state ? (state.role==='host'?host():student()) : ui.page==='create'?createPage():ui.page==='join'&&ui.lobby?joinPage():home());
  document.querySelectorAll('details[data-card-detail]').forEach(el=>{if(openDetails.includes(el.dataset.cardDetail))el.open=true;});
  const target = focusId ? document.getElementById(focusId) : focusName ? [...document.querySelectorAll('[data-island-name]')].find(e=>e.dataset.islandName===focusName) : null;
  if (target) {
    // Local text currently being typed takes precedence over a re-render.
    if (focusedValue !== undefined && !['room-code','group-switch'].includes(focusId)) target.value = focusedValue;
    target.focus({ preventScroll:true });
    if (selection && target.setSelectionRange && !['select-one','number'].includes(target.type)) target.setSelectionRange(...selection);
  }
  syncBusy();
}
function persistIdeaDraft() { if (session && state?.me) localStorage.setItem(`kj-draft:${session.code}:${state.me.id}`,JSON.stringify(ui.ideaDraft)); }
function loadIdeaDraft() { if (state?.group.phase==='ideation'&&!state.me.ideaSubmitted) try { const draft = JSON.parse(localStorage.getItem(`kj-draft:${session.code}:${state.me.id}`)); if (Array.isArray(draft)) ui.ideaDraft=draft; } catch {} }
async function confirmDialog(title, text, label = '確認', content = '') {
  return new Promise(resolve=>{
    $('#dialog-root').innerHTML=`<dialog id="confirm-dialog"><form method="dialog"><h2>${esc(title)}</h2><p>${esc(text)}</p>${content}<div class="dialog-actions"><button value="cancel" class="secondary">取消</button><button value="confirm" class="primary">${esc(label)}</button></div></form></dialog>`;
    const dialog=$('#confirm-dialog'); dialog.addEventListener('close',()=>{const value=dialog.returnValue==='confirm';dialog.remove();resolve(value);},{once:true});dialog.showModal();
  });
}
function currentBoard(mode) { return mode==='personal'?state.me.board:state.group.shared; }
async function saveBoard(mode, board) {
  if (mode==='personal') return action('saveSort',{board});
  const g=state.group; return action('saveShared',{board, narrative:g.shared.narrative,version:g.shared.version});
}
let nameTimer;
async function flushIslandNames() {
  clearTimeout(nameTimer);
  if(busy){nameTimer=setTimeout(flushIslandNames,200);return false;}
  for(const [islandId,draft] of Object.entries(ui.islandDrafts)){
    const board=structuredClone(currentBoard(draft.mode));
    const island=board.groups.find(g=>g.id===islandId);
    if(!island){delete ui.islandDrafts[islandId];continue;}
    island.name=draft.text;
    const text=draft.text;
    if(!await saveBoard(draft.mode,board))return false;
    if(ui.islandDrafts[islandId]?.text===text)delete ui.islandDrafts[islandId];
  }
  return true;
}
async function moveCard(mode, card, destination) {
  if (!ui.connected) return notify('目前離線，請等連線恢復後再移動。',true);
  const board=structuredClone(currentBoard(mode));board.assignments[card]=destination==='wolf'?null:destination;
  await saveBoard(mode,board);
}
async function saveNarrative(finish = false) {
  if(!await flushIslandNames())return;
  const g=state.group;
  if (ui.narrativeDirty && g.shared.narrative !== ui.narrativeBase) {
    const proceed=await confirmDialog('另一位組員已更新敘述','你的文字仍保留在編輯框。確認後會以你的版本取代目前敘述。','使用我的版本',`<div class="conflict-copy"><b>目前共同版</b><p>${esc(g.shared.narrative||'（空白）')}</p><b>你的版本</b><p>${esc(ui.narrative)}</p></div>`);
    if (!proceed) return;
  }
  const text=ui.narrative;
  if (await action(finish?'finish':'saveShared',{board:g.shared,narrative:text,version:g.shared.version})) { ui.narrativeDirty=false; ui.narrativeBase=text.trim();ui.narrative=text.trim();storeNarrative();render();notify(finish?'小組成果已完成！':'敘述已儲存'); }
}
document.addEventListener('submit', async event=>{
  if (!['lookup-form','create-form','join-form','idea-form'].includes(event.target.id)) return;
  event.preventDefault(); const form=event.target, data=Object.fromEntries(new FormData(form));
  try {
    if (form.id==='lookup-form') { ui.lobby=await api(`/api/lobby?code=${encodeURIComponent(data.code.trim().toUpperCase())}`);ui.page='join';render(); }
    else if (form.id==='create-form') { if(busy)return;busy=true;const value=await api('/api/rooms',data,null);await enter(value); }
    else if (form.id==='join-form') { if(busy)return;busy=true;const value=await api('/api/join',{...data,code:ui.lobby.code},null);await enter({...value,nickname:data.nickname});loadIdeaDraft();render(); }
    else {
      const text=data.text.trim();if(!text)return;
      if (ui.ideaEdit) { const card=ui.ideaDraft.find(c=>c.id===ui.ideaEdit);if(card)card.text=text;ui.ideaEdit=null; }
      else { if(ui.ideaDraft.length>=24)return notify('最多 24 張卡片，請先整理現有內容。',true);ui.ideaDraft.push({id:uid(),text}); }
      ui.ideaText='';persistIdeaDraft();render();$('#idea-text')?.focus();
    }
  } catch(error) {notify(error.message,true);} finally {busy=false;syncBusy();}
});
document.addEventListener('input',event=>{
  if(event.target.id==='idea-text')ui.ideaText=event.target.value;
  if(event.target.id==='narrative') { if(!ui.narrativeDirty)ui.narrativeBase=state.group.shared.narrative;ui.narrativeDirty=true;ui.narrative=event.target.value;storeNarrative();const status=$('.narrative-actions .small');if(status)status.textContent='有尚未儲存的敘述 · 由小組共同撰寫'; }
  if(event.target.dataset.islandName){const el=event.target;ui.islandDrafts[el.dataset.islandName]={mode:el.dataset.mode,text:el.value};clearTimeout(nameTimer);nameTimer=setTimeout(flushIslandNames,650);}
});
document.addEventListener('keydown',event=>{if(event.target.id==='idea-text'&&event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();$('#idea-form').requestSubmit();}});
document.addEventListener('change',async event=>{
  const el=event.target;
  if(el.id==='group-switch'){ui.selectedGroup=el.value;render();}
  if(el.dataset.move) await moveCard(el.dataset.mode,el.dataset.move,el.value);
  if(el.dataset.islandName)await flushIslandNames();
});
document.addEventListener('click',async event=>{
  const el=event.target.closest('[data-action]');if(!el)return;event.preventDefault();const name=el.dataset.action;
  try {
    if(name==='home') {if(ui.narrativeDirty && !await confirmDialog('敘述還沒同步','草稿已留在此瀏覽器，稍後可用原身分繼續。其他組員目前看不到這份草稿。','離開畫面'))return;if(Object.keys(ui.islandDrafts).length&&!await flushIslandNames())return;clearTimeout(nameTimer);disconnect();session=null;state=null;sessionStorage.removeItem('kj-active');ui.page='home';ui.narrativeDirty=false;await loadActivity();render();}
    else if(name==='createPage'){ui.page='create';render();}
    else if(name==='joinGroup'){ui.lobby=ui.activity;ui.joinGroupId=el.dataset.id;ui.page='join';render();}
    else if(name==='resume'){await enter(savedSessions()[Number(el.dataset.index)]);loadIdeaDraft();render();}
    else if(name==='start'){if(await confirmDialog('大家都到齊了嗎？','開始後會鎖定名單，學生無法再加入或換組。每組會依自己的完成進度進入下一階段。','開始獨立發想'))await action('start');}
    else if(name==='copyLink'){const url=new URL('./',location.href).href;try{await navigator.clipboard.writeText(url);notify('已複製加入連結');}catch{await confirmDialog('學生加入連結','選取並複製以下連結。','關閉',`<input readonly value="${esc(url)}" aria-label="加入連結">`);}}
    else if(name==='selectGroup'){ui.selectedGroup=el.dataset.id;ui.filter='all';render();}
    else if(name==='removeMember'){if(await confirmDialog(`移出 ${el.dataset.name}？`,'這位學生可以在活動開始前重新加入。','移出學生'))await action('removeMember',{memberId:el.dataset.id});}
    else if(name==='editIdea'){const c=ui.ideaDraft.find(c=>c.id===el.dataset.id);ui.ideaEdit=c.id;ui.ideaText=c.text;render();$('#idea-text').focus();}
    else if(name==='deleteIdea'){ui.ideaDraft=ui.ideaDraft.filter(c=>c.id!==el.dataset.id);if(ui.ideaEdit===el.dataset.id){ui.ideaEdit=null;ui.ideaText='';}persistIdeaDraft();render();}
    else if(name==='submitIdeas') {if(ui.ideaText.trim()){notify('輸入框還有未新增的想法，請先新增卡片。',true);return;}if(await confirmDialog('送出你的想法？','送出後不能修改；全組完成後，卡片才會一起公開。','確認送出'))await action('submitIdeas',{ideas:ui.ideaDraft});}
    else if(name==='submitSort'){if(!await flushIslandNames())return;if(await confirmDialog('完成個人分群？','保留的一匹狼會一併送出。你的分群將鎖定，並永久保留作為個人原始版本。','完成分群'))await action('submitSort',{board:state.me.board});}
    else if(name==='addIsland'){const board=structuredClone(currentBoard(el.dataset.mode));if(board.groups.length>=40)return notify('最多 40 座島嶼。',true);board.groups.push({id:uid(),name:`島嶼 ${board.groups.length+1}`});await saveBoard(el.dataset.mode,board);}
    else if(name==='deleteIsland'){const mode=el.dataset.mode;if(!await confirmDialog('移除這座島嶼？','其中的卡片會回到「一匹狼」。','移除島嶼'))return;const board=structuredClone(currentBoard(mode));board.groups=board.groups.filter(g=>g.id!==el.dataset.id);for(const card in board.assignments)if(board.assignments[card]===el.dataset.id)board.assignments[card]=null;await saveBoard(mode,board);}
    else if(name==='tab'){ui.tab=el.dataset.value;render();}
    else if(name==='filter'){ui.filter=el.dataset.value;render();}
    else if(name==='saveNarrative')await saveNarrative();
    else if(name==='finish'){if(await confirmDialog('完成這一組的成果？','每座島嶼需命名且有卡片，並填寫整體敘述。完成後仍可重新開啟編輯。','完成成果'))await saveNarrative(true);}
    else if(name==='reopen')await action('reopen',{version:state.group.shared.version});
    else if(name==='archiveDialog')await confirmDialog('你的個人原始版','這是你送出的版本，已鎖定保存。','關閉',boardEditor(state.me.board,state.group.cards,{readonly:true}));
    else if(name==='export'){const result=await api(`/api/export?code=${state.code}`);const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`kj-${state.code}.json`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('已匯出共同成果與個人原始版');}
  }catch(error){notify(error.message,true);}
});
// Pointer events work with mouse, touch and pen. Only the grip suppresses scrolling.
let drag=null;
document.addEventListener('pointerdown',event=>{
  const handle=event.target.closest('.drag-handle');if(!handle || event.button!==0 || busy)return;
  const card=handle.closest('[data-card]'),section=handle.closest('.board-section');
  drag={pointerId:event.pointerId,card:card.dataset.card,mode:section.dataset.mode,x:event.clientX,y:event.clientY,active:false,handle};
  handle.setPointerCapture(event.pointerId);event.preventDefault();
});
document.addEventListener('pointermove',event=>{
  if(!drag || event.pointerId!==drag.pointerId)return;event.preventDefault();
  if(!drag.active && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>5){drag.active=true;document.body.classList.add('dragging');const ghost=document.createElement('div');ghost.id='drag-ghost';ghost.textContent=state.group.cards.find(c=>c.id===drag.card)?.text;document.body.append(ghost);const dock=document.createElement('div');dock.id='drop-dock';const board=currentBoard(drag.mode);dock.innerHTML=`<span>放到這座島嶼</span><div>${[{id:'wolf',name:'一匹狼'},...board.groups].map(g=>`<div data-island="${esc(g.id)}" data-mode="${esc(drag.mode)}">${esc(g.name||'未命名島嶼')}</div>`).join('')}</div>`;document.body.append(dock);}
  if(!drag.active)return;const ghost=$('#drag-ghost');ghost.style.left=`${event.clientX+12}px`;ghost.style.top=`${event.clientY+12}px`;
  document.querySelectorAll('.drop-target').forEach(e=>e.classList.remove('drop-target'));
  const island=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-island]');if(island)island.classList.add('drop-target');
  if(event.clientY<100)window.scrollBy(0,-14);else if(event.clientY>innerHeight-100)window.scrollBy(0,14);
});
async function endDrag(event){if(!drag||event.pointerId!==drag.pointerId)return;const current=drag;drag=null;const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-island]');const destination=target?.dataset.island;$('#drag-ghost')?.remove();$('#drop-dock')?.remove();document.body.classList.remove('dragging');document.querySelectorAll('.drop-target').forEach(e=>e.classList.remove('drop-target'));if(current.active&&destination&&event.type!=='pointercancel')await moveCard(current.mode,current.card,destination);else if(current.active)render();}
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
window.addEventListener('beforeunload',event=>{if(ui.narrativeDirty||ui.ideaText.trim()||Object.keys(ui.islandDrafts).length){event.preventDefault();event.returnValue='';}});
try { const active=JSON.parse(sessionStorage.getItem('kj-active'));if(active){await enter(active);loadIdeaDraft();render();}else {await loadActivity();const groupNumber=Number(new URLSearchParams(location.search).get('group'));if(ui.activity&&groupNumber>0){const group=ui.activity.groups.find(g=>g.number===groupNumber);if(group){ui.lobby=ui.activity;ui.joinGroupId=group.id;ui.page='join';}}render();} }catch{render();}
setInterval(()=>{if(!state&&ui.page==='home')loadActivity();},5000);


document.addEventListener('submit',async event=>{if(event.target.id!=='room-code-form')return;event.preventDefault();activityCode=String(new FormData(event.target).get('code')||'').trim().toUpperCase();await loadActivity();if(!ui.activity)notify('找不到這個活動，請向主持人確認代碼。',true);});
const share=document.createElement('p');share.id='kj-invite';share.style.cssText='margin:0;padding:10px 20px;background:#edf3ff;color:#17283e';document.getElementById('hub-bar').after(share);
function showInvite(){if(!state){share.hidden=true;return;}share.hidden=false;share.textContent='活動代碼：'+state.code+'　分享連結：https://toefu.app/apps/kj/?code='+state.code;}
setInterval(showInvite,1000);
