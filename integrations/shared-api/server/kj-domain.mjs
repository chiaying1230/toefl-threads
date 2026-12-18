const randomUUID=()=>crypto.randomUUID();
function randomBytes(n){const a=crypto.getRandomValues(new Uint8Array(n));a.readUInt32BE=()=>new DataView(a.buffer).getUint32(0);a.toString=()=>btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');return a;}

export class AppError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
export const fail = (message, status) => { throw new AppError(message, status); };
export const id = () => randomUUID();
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
export const secret = () => randomBytes(32).toString('base64url');
// Runtime room identities are verified Firebase UIDs, never client-supplied bearer secrets.
export const digest = value => value || '';
export function clean(value, label, max = 200) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) fail(`${label}請填入 1–${max} 個字。`);
  return value.trim();
}
export function createRoom(input, codes = []) {
  const question = clean(input.question, '活動題目', 300);
  const title = clean(input.title || '一起看見想法的形狀', '活動名稱', 60);
  const groupCount = Number(input.groupCount);
  if (!Number.isInteger(groupCount) || groupCount < 1 || groupCount > 12) fail('組數需為 1–12 組。');
  let code;
  do { code = Array.from(randomBytes(6), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join(''); } while (codes.includes(code));
  const token = secret();
  return { token, room: { code, title, question, hostHash: digest(token), revision: 1, createdAt: new Date().toISOString(), phase: 'lobby',
    groups: Array.from({ length: groupCount }, (_, i) => ({ id: id(), name: `第 ${i + 1} 組`, phase: 'lobby', members: [], cards: [], shared: { groups: [], assignments: {}, narrative: '', version: 0 } })) } };
}
export function authenticate(room, verifiedUid) {
 if(room.hostHash===verifiedUid)return {role:'host'};
 for(const group of room.groups)for(const member of group.members)if(member.tokenHash===verifiedUid)return {role:'student',groupId:group.id,memberId:member.id};
 fail('你尚未加入這個活動。',403);
}
export function joinRoom(room, input) {
  if (room.phase !== 'lobby') fail('活動已開始，名單已鎖定。請聯絡主持人。', 409);
  const group = room.groups.find(g => g.id === input.groupId);
  if (!group) fail('請選擇組別。');
  if (group.members.length >= 8) fail('本組已滿 8 人，請選擇其他組別。');
  const nickname = clean(input.nickname, '暱稱', 24);
  if (group.members.some(m => m.nickname.toLocaleLowerCase() === nickname.toLocaleLowerCase())) fail('本組已有相同暱稱，請換一個暱稱。');
  const token = secret();
  const member = { id: id(), nickname, tokenHash: digest(token), ideas: [], ideaSubmitted: false, sortSubmitted: false, board: { groups: [], assignments: {} } };
  group.members.push(member);
  return { token, memberId: member.id };
}
export function validateBoard(board, cards, requireNamed = false) {
  if (!board || !Array.isArray(board.groups) || board.groups.length > 40 || !board.assignments || typeof board.assignments !== 'object' || Array.isArray(board.assignments)) fail('分群資料格式有誤。');
  const groupIds = new Set();
  const groups = board.groups.map(g => {
    if (!g || typeof g.id !== 'string' || !SAFE_ID.test(g.id) || groupIds.has(g.id) || g.id === 'wolf') fail('群組編號重複或無效。');
    groupIds.add(g.id);
    const name = typeof g.name === 'string' ? g.name.trim() : '';
    if (name.length > 60 || (requireNamed && !name)) fail('請為每一個島嶼命名（最多 60 字）。');
    return { id: g.id, name };
  });
  const assignments = {};
  const cardIds = new Set(cards.map(c => c.id));
  for (const [card, group] of Object.entries(board.assignments)) {
    if (!cardIds.has(card) || (group !== null && !groupIds.has(group))) fail('卡片或群組已不存在，請重新整理。', 409);
    assignments[card] = group;
  }
  for (const card of cards) if (!(card.id in assignments)) assignments[card.id] = null;
  return { groups, assignments };
}
export function compareGroup(group) {
  const n = group.members.length;
  return group.cards.map(card => {
    const evidence = group.members.map(member => {
      const gid = member.board.assignments[card.id];
      const peers = gid == null ? [] : group.cards.filter(c => c.id !== card.id && member.board.assignments[c.id] === gid).map(c => c.id).sort();
      return { memberId: member.id, nickname: member.nickname, groupName: gid == null ? '一匹狼' : member.board.groups.find(g => g.id === gid)?.name || '未命名島嶼', peers, wolf: gid == null };
    });
    let distance = 0, pairs = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = new Set(evidence[i].peers), b = new Set(evidence[j].peers);
      const union = new Set([...a, ...b]);
      distance += union.size ? 1 - [...a].filter(x => b.has(x)).length / union.size : 0;
      pairs++;
    }
    const score = pairs ? distance / pairs : 0;
    return { cardId: card.id, participants: n, patterns: new Set(evidence.map(e => JSON.stringify(e.peers))).size,
      score, level: n < 2 ? 'insufficient' : score >= 0.6 ? 'high' : score <= 0.2 ? 'low' : 'medium', evidence };
  }).sort((a, b) => b.score - a.score);
}
export function applyAction(room, actor, input) {
  const { action, data = {} } = input;
  if (actor.role === 'host') {
    if (action === 'start') {
      if (room.phase !== 'lobby') fail('活動已開始。', 409);
      if (!room.groups.some(g => g.members.length)) fail('至少需要一位學生加入。');
      room.phase = 'live';
      for (const group of room.groups) if (group.members.length) group.phase = 'ideation';
    } else if (action === 'removeMember') {
      if (room.phase !== 'lobby') fail('活動開始後不能更動名單。', 409);
      for (const group of room.groups) group.members = group.members.filter(m => m.id !== data.memberId);
    } else fail('主持人不能代替學生編輯成果。', 403);
    return;
  }
  const group = room.groups.find(g => g.id === actor.groupId);
  const member = group.members.find(m => m.id === actor.memberId);
  if (action === 'saveIdeas' || action === 'submitIdeas') {
    if (group.phase !== 'ideation' || member.ideaSubmitted) fail('個人發想已鎖定。', 409);
    if (!Array.isArray(data.ideas) || data.ideas.length > 24) fail('每人最多 24 張卡片。');
    const ideas = data.ideas.map(c => { if (!c || typeof c.id !== 'string' || !SAFE_ID.test(c.id)) fail('卡片編號無效。'); return {id:c.id,text:clean(c.text,'卡片內容')}; });
    if (new Set(ideas.map(c => c.id)).size !== ideas.length) fail('卡片編號重複。');
    if (action === 'submitIdeas' && ideas.length < 5) fail('至少需要 5 張卡片才能送出。');
    member.ideas = ideas;
    if (action === 'submitIdeas') member.ideaSubmitted = true;
    if (group.members.every(m => m.ideaSubmitted)) {
      group.cards = group.members.flatMap(m => m.ideas.map(c => ({ id: id(), text: c.text })));
      // Freeze one shuffled, author-free pool for the whole group.
      for (let i = group.cards.length - 1; i > 0; i--) { const j = randomBytes(4).readUInt32BE() % (i + 1); [group.cards[i], group.cards[j]] = [group.cards[j], group.cards[i]]; }
      group.phase = 'sorting';
      for (const m of group.members) m.board = { groups: [], assignments: Object.fromEntries(group.cards.map(c => [c.id, null])) };
    }
  } else if (action === 'saveSort' || action === 'submitSort') {
    if (group.phase !== 'sorting' || member.sortSubmitted) fail('個人分群已鎖定。', 409);
    member.board = validateBoard(data.board, group.cards);
    if (action === 'submitSort') member.sortSubmitted = true;
    if (group.members.every(m => m.sortSubmitted)) {
      group.phase = 'discussion';
      group.shared.assignments = Object.fromEntries(group.cards.map(c => [c.id, null]));
      group.comparison = compareGroup(group);
    }
  } else if (['saveShared', 'finish', 'reopen'].includes(action)) {
    if (!['discussion', 'completed'].includes(group.phase)) fail('全員完成個人分群後，才會開放小組討論。', 409);
    if (data.version !== group.shared.version) fail('其他組員剛更新了共同版，已載入最新版本。請再次操作；尚未儲存的文字會保留。', 409);
    if (action === 'reopen') {
      if (group.phase !== 'completed') fail('目前成果仍可編輯。');
      group.phase = 'discussion';
    } else {
      if (group.phase === 'completed') fail('請先重新開啟成果編輯。', 409);
      const board = validateBoard(data.board, group.cards, action === 'finish');
      const narrative = typeof data.narrative === 'string' ? data.narrative.trim() : '';
      if (narrative.length > 4000) fail('敘述最多 4000 字。');
      if (action === 'finish') {
        if (!board.groups.length) fail('請建立至少一個有命名的島嶼，再完成敘述。');
        if (board.groups.some(g => !group.cards.some(c => board.assignments[c.id] === g.id))) fail('請移除空的島嶼，或放入卡片。');
        if (!narrative) fail('請寫下小組的整體敘述。');
        group.phase = 'completed';
      }
      Object.assign(group.shared, board, { narrative });
    }
    group.shared.version++;
  } else fail('找不到此操作。');
}
export function projectRoom(room, actor) {
  const base = { code: room.code, title: room.title, question: room.question, phase: room.phase, revision: room.revision, role: actor.role };
  const publicGroup = group => ({ id: group.id, name: group.name, phase: group.phase, members: group.members.map(m => ({ id: m.id, nickname: m.nickname, ideaSubmitted: m.ideaSubmitted, sortSubmitted: m.sortSubmitted })),
    cardCount: group.cards.length, ideaDone: group.members.filter(m => m.ideaSubmitted).length, sortDone: group.members.filter(m => m.sortSubmitted).length });
  const results = group => ['discussion', 'completed'].includes(group.phase) ? { cards: group.cards, comparison: group.comparison || compareGroup(group), shared: group.shared } : {};
  if (actor.role === 'host') return { ...base, groups: room.groups.map(g => ({ ...publicGroup(g), ...results(g) })) };
  const group = room.groups.find(g => g.id === actor.groupId);
  const member = group.members.find(m => m.id === actor.memberId);
  return { ...base, group: { ...publicGroup(group), ...results(group), ...(['sorting','discussion','completed'].includes(group.phase) ? { cards: group.cards } : {}) },
    me: { id: member.id, nickname: member.nickname, ideas: member.ideas, ideaSubmitted: member.ideaSubmitted, sortSubmitted: member.sortSubmitted,
      ...(['sorting', 'discussion', 'completed'].includes(group.phase) ? { board: member.board } : {}) } };
}
export function exportRoom(room) {
  return { schemaVersion: 1, exportedAt: new Date().toISOString(), ...projectRoom(room, { role: 'host' }),
    archives: room.groups.map(g => ({ group: g.name, individuals: g.members.map(m => ({ nickname: m.nickname, ideas: m.ideas, board: m.board, ideaSubmitted: m.ideaSubmitted, sortSubmitted: m.sortSubmitted })) })) };
}
