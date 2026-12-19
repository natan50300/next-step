import test from "node:test";
import assert from "node:assert/strict";
import { calendarFile, dueReminders, isDone, nextStep, ordered, reveal } from "../logic.js";
const T = "2026-12-20";
const task = (id, o = {}) => ({ id, title: id, priority: 2, due: "", created: T, steps: [], done: false, ...o });
const ids = (l) => l.map((t) => t.id);

test("priority decides when there are no dates", () =>
  assert.deepEqual(ids(ordered([task("low", { priority: 1 }), task("high", { priority: 3 }), task("mid")], T)), ["high", "mid", "low"]));
test("a close date can pass a higher priority, a far one cannot", () => {
  assert.equal(ordered([task("high", { priority: 3 }), task("today", { priority: 1, due: T })], T)[0].id, "today");
  assert.equal(ordered([task("high", { priority: 3 }), task("far", { due: "2027-02-01" })], T)[0].id, "high");
});
test("not now: to the end today, back tomorrow", () => {
  const l = [task("a", { priority: 3, later: { day: T, n: 1 } }), task("b", { priority: 1 })];
  assert.deepEqual(ids(ordered(l, T)), ["b", "a"]);
  assert.deepEqual(ids(ordered(l, "2026-12-21")), ["a", "b"]);
});
test("steps: the first open one is next, the task ends with the last", () => {
  const t = task("x", { steps: [{ title: "1", done: true }, { title: "2", done: false }] });
  assert.equal(nextStep(t).title, "2");
  assert.equal(isDone(t), false);
  t.steps[1].done = true;
  assert.equal(isDone(t), true);
  assert.deepEqual(ordered([t], T), []);
});
test("reminders: once, or every day until done", () => {
  const at = (s) => new Date(`${s}:00`);
  const once = task("o", { remind: { date: T, time: "09:00" } });
  assert.equal(dueReminders([once], at(`${T}T08:59`)).length, 0);
  assert.equal(dueReminders([once], at(`${T}T09:00`)).length, 1);
  assert.equal(dueReminders([once], at("2026-12-21T07:00")).length, 1);
  once.remind.shown = T;
  assert.equal(dueReminders([once], at("2026-12-21T09:00")).length, 0);
  const daily = task("d", { remind: { date: T, time: "09:00", daily: true, shown: T } });
  assert.equal(dueReminders([daily], at(`${T}T10:00`)).length, 0);
  assert.equal(dueReminders([daily], at("2026-12-21T09:00")).length, 1);
  daily.remind.again = +at(`${T}T11:00`);
  assert.equal(dueReminders([daily], at(`${T}T10:59`)).length, 0);
  assert.equal(dueReminders([daily], at(`${T}T11:00`)).length, 1);
  daily.done = true;
  assert.equal(dueReminders([daily], at("2026-12-21T09:00")).length, 0);
});
test("calendar file: alarm, escaping, short lines", () => {
  const f = calendarFile(task("להוציא רישיון, טופס; ועוד הרבה מילים כדי שהשורה תהיה ארוכה מאוד", { remind: { date: T, time: "18:30", daily: true } }), new Date());
  assert.match(f, /DTSTART:20261220T183000/);
  assert.match(f, /RRULE:FREQ=DAILY/);
  assert.match(f, /TRIGGER:PT0M/);
  assert.ok(f.includes("\\,") && f.includes("\\;"));
  assert.ok(f.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75));
});
test("six steps finish a picture and start the next", () => {
  const s = { scene: 1, open: 0, album: [] };
  for (let i = 0; i < 5; i++) assert.equal(reveal(s, 2, T), null);
  assert.equal(reveal(s, 2, T), 1);
  assert.deepEqual(s, { scene: 0, open: 0, album: [{ scene: 1, day: T }] });
});
