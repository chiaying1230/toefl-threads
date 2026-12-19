// Daily totals for the owner page /admin/ (GitHub Actions: .github/workflows/owner-stats.yml).
// Reads with the admin key and writes ONE document, adminStats/latest, which firestore.rules shows only to the hubAdmin role.
// The document holds totals only: never a user id, name, email, message or any other raw record.
//   • weeks are the last 7 complete days in Taiwan time, compared with the 7 days before;
//   • tool use covers only people who agreed to the shared records (hubUsers), and only records made after they agreed;
//   • the owner's own account is left out, so testing does not inflate the numbers;
//   • at most MAX_EVENTS records are read per run; past that the result is marked partial instead of using up the daily quota.
import { pathToFileURL } from "node:url";

export const TOOLS = ["toefu", "pr97", "readplus", "where-they-sit", "zhuyin", "quickdo", "kj", "caption"];
export const MAX_EVENTS = 15000;
const DAY = 86400000, TAIPEI = 8 * 3600000, PAGE = 500, KEEP_HISTORY = 180;

export const dayKey = (ms) => new Date(ms + TAIPEI).toISOString().slice(0, 10);
const dayStart = (ms) => Math.floor((ms + TAIPEI) / DAY) * DAY - TAIPEI;

function toolOf(e) {
  if (e.tool !== "hub") return TOOLS.includes(e.tool) ? e.tool : null;
  if (e.kind !== "open") return null;
  try { const t = JSON.parse(e.payload).tool; return TOOLS.includes(t) ? t : null; } catch { return null; }
}

async function accounts(auth, t) {
  const out = { total: 0, newWeek: 0, newPrev: 0, seenWeek: 0 }, owners = new Set();
  let token;
  do {
    const page = await auth.listUsers(1000, token);
    for (const u of page.users) {
      if (u.customClaims?.hubAdmin === true) { owners.add(u.uid); continue; }
      out.total++;
      const made = Date.parse(u.metadata.creationTime);
      const seen = Date.parse(u.metadata.lastRefreshTime || u.metadata.lastSignInTime || "");
      if (made >= t.week && made < t.end) out.newWeek++;
      else if (made >= t.prev && made < t.week) out.newPrev++;
      if (seen >= t.week) out.seenWeek++;
    }
    token = page.pageToken;
  } while (token);
  return { out, owners };
}

async function content(db, Timestamp, t) {
  const at = Timestamp.fromMillis, out = {};
  await Promise.all(["posts", "comments", "reports"].map(async (name) => {
    const c = db.collection(name), n = async (q) => (await q.count().get()).data().count;
    const [total, week, prev] = await Promise.all([
      n(c),
      n(c.where("createdAt", ">=", at(t.week)).where("createdAt", "<", at(t.end))),
      n(c.where("createdAt", ">=", at(t.prev)).where("createdAt", "<", at(t.week)))]);
    out[name] = { total, week, prev };
  }));
  return out;
}

async function quiz(db, t) {
  const days = Array.from({ length: 14 }, (_, i) => dayKey(t.prev + i * DAY));
  const [all, ...docs] = await db.getAll(db.doc("quizStats/all"), ...days.map((d) => db.doc("quizStats/day-" + d)));
  const n = docs.map((d) => d.data()?.n || 0), sum = (a) => a.reduce((x, y) => x + y, 0);
  return { total: all.data()?.n || 0, prev: sum(n.slice(0, 7)), week: sum(n.slice(7)) };
}

async function tools(db, Timestamp, FieldPath, t, owners, maxEvents) {
  const blank = () => ({ users: new Map(), events: 0 });
  const week = new Map(TOOLS.map((k) => [k, blank()])), prev = new Map(TOOLS.map((k) => [k, blank()]));
  const daily = new Map(Array.from({ length: 14 }, (_, i) => [dayKey(t.prev + i * DAY), new Set()]));
  const people = await db.collection("hubUsers").select("consentedAt").get();
  let read = 0, partial = false, agreed = 0;
  for (const person of people.docs) {
    if (owners.has(person.id)) continue;
    agreed++;
    if (partial) continue;
    const since = Math.max(t.prev, person.data().consentedAt?.toMillis?.() ?? Infinity);
    if (!(since < t.end)) continue;
    let last = null;
    for (;;) {
      const room = maxEvents - read;
      if (room <= 0) { partial = true; break; }
      const size = Math.min(PAGE, room);
      let q = person.ref.collection("events").where("receivedAt", ">=", Timestamp.fromMillis(since)).where("receivedAt", "<", Timestamp.fromMillis(t.end))
        .orderBy("receivedAt").select("tool", "kind", "payload", "receivedAt").limit(size);
      if (last) q = q.startAfter(last);
      const snap = await q.get();
      read += snap.size;
      for (const d of snap.docs) {
        const e = d.data(), tool = toolOf(e);
        if (!tool) continue;
        const ms = e.receivedAt.toMillis(), day = dayKey(ms), g = (ms >= t.week ? week : prev).get(tool);
        g.events++;
        if (!g.users.has(person.id)) g.users.set(person.id, new Set());
        g.users.get(person.id).add(day);
        daily.get(day).add(person.id);
      }
      if (snap.size < size) break;
      last = snap.docs[snap.docs.length - 1];
    }
  }
  const distinct = (m) => new Set([...m.values()].flatMap((g) => [...g.users.keys()])).size;
  return {
    agreed, partial, week: distinct(week), prev: distinct(prev),
    daily: [...daily].map(([day, s]) => ({ day, people: s.size })),
    list: TOOLS.map((tool) => {
      const w = week.get(tool);
      return { tool, people: w.users.size, prev: prev.get(tool).users.size, returning: [...w.users.values()].filter((d) => d.size >= 2).length, events: w.events };
    })
  };
}

export async function ownerStats({ db, auth, Timestamp, FieldPath, now = new Date(), maxEvents = MAX_EVENTS }) {
  const end = dayStart(now.getTime()), t = { end, week: end - 7 * DAY, prev: end - 14 * DAY };
  const { out: users, owners } = await accounts(auth, t);
  const [posts, quizzes, use] = await Promise.all([content(db, Timestamp, t), quiz(db, t), tools(db, Timestamp, FieldPath, t, owners, maxEvents)]);
  const ref = db.doc("adminStats/latest"), old = (await ref.get()).data();
  const point = { day: dayKey(end - DAY), accounts: users.total, people: use.week };
  const history = [...(Array.isArray(old?.history) ? old.history : []).filter((h) => h.day < point.day), point].slice(-KEEP_HISTORY);
  const stats = { version: 1, updatedAt: Timestamp.fromDate(now), from: dayKey(t.week), to: dayKey(end - DAY), accounts: users, content: posts, quiz: quizzes, use, history };
  await ref.set(stats);
  return stats;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { initializeApp, cert } = await import("firebase-admin/app");
  const { getFirestore, Timestamp, FieldPath } = await import("firebase-admin/firestore");
  const { getAuth } = await import("firebase-admin/auth");
  const key = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "null");
  if (key?.project_id !== "toefl-threads") throw new Error("FIREBASE_SERVICE_ACCOUNT is missing or for another project.");
  const app = initializeApp({ credential: cert(key), projectId: key.project_id });
  const s = await ownerStats({ db: getFirestore(app), auth: getAuth(app), Timestamp, FieldPath });
  // This log is public while the repository is: say that it worked, not the numbers.
  console.log("Owner totals updated for " + s.from + " to " + s.to + (s.use.partial ? " (partial: record limit reached)." : "."));
}
