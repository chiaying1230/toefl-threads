// Owner totals job and its access rule, against the Firestore emulator (made-up records only).
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp, FieldPath } from "firebase-admin/firestore";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, setDoc, deleteDoc, collection } from "firebase/firestore";
import { ownerStats, dayKey } from "./owner-stats.js";

const projectId = "demo-toefu-owner";
let db, env;
before(async () => {
  db = getFirestore(initializeApp({ projectId }, "owner-stats"));
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8089").split(":");
  env = await initializeTestEnvironment({ projectId, firestore: { host, port: +port, rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8") } });
});
beforeEach(() => env.clearFirestore());
after(() => env.cleanup());

// 04:30 Taiwan time on 2026-12-19: the week is 12-12 … 12-18, the one before 12-05 … 12-11.
const now = new Date("2026-12-18T20:30:00Z");
const at = (s) => Timestamp.fromDate(new Date(s + "+08:00"));
const user = (uid, made, seen, claims) => ({ uid, email: uid + "@example.test", displayName: "Name " + uid, customClaims: claims, metadata: { creationTime: made, lastSignInTime: made, lastRefreshTime: seen } });
const auth = (users) => ({ listUsers: async (n, token) => { const i = +(token || 0); return { users: users.slice(i, i + 2), pageToken: i + 2 < users.length ? String(i + 2) : undefined }; } });
const people = auth([
  user("alice", "2026-12-13T01:00:00Z", "2026-12-18T01:00:00Z"), user("bob", "2026-12-06T01:00:00Z", "2026-12-07T01:00:00Z"),
  user("carol", "2026-10-01T01:00:00Z", "2026-12-15T01:00:00Z"), user("owner", "2026-09-01T01:00:00Z", "2026-12-18T01:00:00Z", { hubAdmin: true })]);
const run = (over = {}) => ownerStats({ db, auth: people, Timestamp, FieldPath, now, ...over });
let n = 0;
const event = (uid, tool, when, kind = "start", payload = '{"secret":"private text"}') => db.doc(`hubUsers/${uid}/events/e${n++}`).set({ uid, tool, kind, payload, receivedAt: at(when) });
const agree = (uid, when = "2026-12-01T00:00:00") => db.doc("hubUsers/" + uid).set({ consentVersion: 2, consentedAt: at(when) });

async function seed() {
  await Promise.all(["alice", "bob", "owner"].map((u) => agree(u)).concat(agree("carol", "2026-12-15T12:00:00")));
  await event("alice", "pr97", "2026-12-12T00:00:00"); await event("alice", "pr97", "2026-12-18T23:59:59");   // both ends of the week, two days
  await event("alice", "pr97", "2026-12-11T23:59:59"); await event("alice", "pr97", "2026-12-19T00:00:00");   // previous week; today is not complete
  await event("bob", "hub", "2026-12-14T10:00:00", "open", '{"tool":"toefu"}'); await event("bob", "hub", "2026-12-14T10:00:00", "open", "broken");
  await event("bob", "zhuyin", "2026-12-04T23:59:59");                                                         // too old
  await event("carol", "pr97", "2026-12-15T11:00:00"); await event("carol", "pr97", "2026-12-16T11:00:00");   // first one is before she agreed
  await event("owner", "kj", "2026-12-16T11:00:00");
  await event("gone", "kj", "2026-12-16T11:00:00");                                                            // withdrew: no hubUsers document
}

test("counts weeks in Taiwan time, returning people, consent and leaves the owner out", async () => {
  await seed();
  const s = await run(), tool = Object.fromEntries(s.use.list.map((r) => [r.tool, r]));
  assert.equal(s.from, "2026-12-12"); assert.equal(s.to, "2026-12-18");
  assert.deepEqual(tool.pr97, { tool: "pr97", people: 2, prev: 1, returning: 1, events: 3 });
  assert.deepEqual(tool.toefu, { tool: "toefu", people: 1, prev: 0, returning: 0, events: 1 });
  assert.equal(tool.kj.people, 0); assert.equal(tool.zhuyin.prev, 0);
  assert.equal(s.use.week, 3); assert.equal(s.use.prev, 1); assert.equal(s.use.agreed, 3); assert.equal(s.use.partial, false);
  assert.equal(s.use.daily.length, 14); assert.equal(s.use.daily.find((d) => d.day === "2026-12-14").people, 1);
  assert.deepEqual(s.accounts, { total: 3, newWeek: 1, newPrev: 1, seenWeek: 2 });
});

test("counts posts, replies, reports and quizzes", async () => {
  await db.doc("posts/a").set({ text: "x", createdAt: at("2026-12-13T10:00:00") }); await db.doc("posts/b").set({ text: "x", createdAt: at("2026-12-06T10:00:00") });
  await db.doc("posts/c").set({ text: "x", createdAt: at("2026-11-06T10:00:00") }); await db.doc("reports/a").set({ text: "x", createdAt: at("2026-12-18T10:00:00") });
  await db.doc("quizStats/all").set({ n: 900 }); await db.doc("quizStats/day-2026-12-12").set({ n: 4 }); await db.doc("quizStats/day-2026-12-11").set({ n: 7 });
  const s = await run();
  assert.deepEqual(s.content.posts, { total: 3, week: 1, prev: 1 }); assert.deepEqual(s.content.comments, { total: 0, week: 0, prev: 0 });
  assert.deepEqual(s.content.reports, { total: 1, week: 1, prev: 0 }); assert.deepEqual(s.quiz, { total: 900, week: 4, prev: 7 });
});

test("the stored document has no ids, names, emails or message text", async () => {
  await seed(); await run();
  const text = JSON.stringify((await db.doc("adminStats/latest").get()).data());
  assert.doesNotMatch(text, /alice|bob|carol|owner|gone|example\.test|Name |private text|uid/);
});

test("a second run the same day replaces its history point; the next day adds one", async () => {
  await seed(); await run(); await run();
  assert.equal((await db.doc("adminStats/latest").get()).data().history.length, 1);
  const s = await run({ now: new Date(now.getTime() + 86400000) });
  assert.deepEqual(s.history.map((h) => h.day), ["2026-12-18", "2026-12-19"]);
});

test("reads every page of records, and stops at the limit marked as partial", async () => {
  await agree("alice");
  const batch = db.batch();   // all with the same timestamp, so paging must not skip ties
  for (let i = 0; i < 499; i++) batch.set(db.doc("hubUsers/alice/events/b" + i), { uid: "alice", tool: "kj", kind: "action", payload: "{}", receivedAt: at("2026-12-16T11:00:00") });
  await batch.commit();
  for (let i = 0; i < 4; i++) await event("alice", "kj", "2026-12-16T11:00:00", "action", "{}");
  assert.equal((await run()).use.list.find((r) => r.tool === "kj").events, 503);
  const cut = await run({ maxEvents: 100 });
  assert.equal(cut.use.partial, true); assert.equal(cut.use.list.find((r) => r.tool === "kj").events, 100);
});

test("only the owner role can read the totals, and nobody can write or list them", async () => {
  await db.doc("adminStats/latest").set({ version: 1 }); await db.doc("adminStats/other").set({ version: 1 });
  const as = (uid, token) => env.authenticatedContext(uid, token).firestore(), ref = (d, id = "latest") => doc(d, "adminStats", id);
  const owner = as("owner", { hubAdmin: true });
  await assertSucceeds(getDoc(ref(owner)));
  for (const d of [env.unauthenticatedContext().firestore(), as("alice"), as("alice", { hubAdmin: false }), as("alice", { hubAdmin: "true" }), as("alice", { admin: true })]) await assertFails(getDoc(ref(d)));
  await assertFails(getDoc(ref(owner, "other"))); await assertFails(getDocs(collection(owner, "adminStats")));
  await assertFails(setDoc(ref(owner), { version: 2 })); await assertFails(deleteDoc(ref(owner)));
  // The role opens the totals only, not other people's records.
  await agree("alice"); await event("alice", "pr97", "2026-12-16T11:00:00");
  await assertFails(getDoc(doc(owner, "hubUsers", "alice"))); await assertFails(getDocs(collection(owner, "hubUsers", "alice", "events")));
  await assertFails(getDoc(doc(owner, "users", "alice")));
});

test("day keys use Taiwan midnight", () => {
  assert.equal(dayKey(Date.parse("2026-12-18T15:59:59Z")), "2026-12-18"); assert.equal(dayKey(Date.parse("2026-12-18T16:00:00Z")), "2026-12-19");
});
