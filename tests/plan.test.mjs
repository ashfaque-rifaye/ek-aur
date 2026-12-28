import test from "node:test";
import assert from "node:assert/strict";
import { plan, streak, totals, week, lastDays, back, between, MOVE, next } from "../app/static/js/plan.js";
const me = { goal: "strong", level: 1, days: [1, 3, 5], sore: [] }; // 28 Dec 2026 is a Monday
const T = "2026-12-28";
const did = (day, moves, extra = {}) => ({ day, moves: moves.map(([id, done, target]) => ({ id, done, target, best: done })), ...extra });
test("dates survive the new year", () => { assert.equal(back("2027-01-01", 1), "2026-12-31"); assert.equal(between("2026-12-30", "2027-01-02"), 3); });
test("first day uses the starting numbers", () => { const p = plan(me, [], T); assert.deepEqual(p.moves.map((m) => [m.id, m.target]), [["squat", 8], ["pushup", 4], ["bridge", 8], ["plank", 15]]); assert.equal(p.restDay, false); });
test("a finished set grows, a missed one shrinks", () => {
  const log = [did("2026-12-21", [["squat", 8, 8], ["pushup", 2, 6]]), did("2026-12-23", [["lunge", 6, 6]]), did("2026-12-25", [["bridge", 8, 8]])];
  const p = plan(me, log, T); // fourth session returns to the first list
  assert.equal(p.moves.find((m) => m.id === "squat").target, 9);
  assert.equal(p.moves.find((m) => m.id === "pushup").target, 4);
});
test("a sore knee removes every knee move for three days", () => {
  const log = [did("2026-12-26", [["squat", 3, 8]], { pain: ["knee"] })];
  const p = plan({ ...me, goal: "lean" }, log, T);
  assert.ok(p.moves.length >= 2); assert.ok(p.moves.every((m) => !MOVE[m.id].joints.includes("knee")));
  assert.deepEqual(plan(me, log, "2026-12-31").resting, []);
});
test("everything sore still leaves something safe", () => { const p = plan({ ...me, sore: ["knee", "back", "shoulder", "wrist"] }, [], T); assert.deepEqual(p.moves.map((m) => m.id), ["bridge"]); });
test("coming back after a break is lighter", () => { const p = plan(me, [did("2026-12-14", [["squat", 20, 20]]), did("2026-12-16", [["lunge", 6, 6]]), did("2026-12-18", [["squat", 20, 20]])], T); assert.ok(p.comeback); assert.equal(p.moves[0].target, 15); });
test("rest days don't break a streak, missed days do", () => {
  const log = ["2026-12-21", "2026-12-23", "2026-12-25"].map((d) => did(d, [["squat", 8, 8]]));
  assert.equal(streak(me, log, T), 3);
  assert.equal(streak(me, [...log, did(T, [["squat", 8, 8]])], T), 4);
  assert.equal(streak(me, log.filter((x) => x.day !== "2026-12-23"), T), 1);
});
test("an abandoned day is not a workout", () => { assert.equal(streak(me, [did("2026-12-25", [["squat", 0, 8]])], T), 0); assert.equal(totals([did(T, [["plank", 30, 30], ["squat", 5, 8]])]).reps, 5); });
test("the week starts on Monday", () => { const w = week(me, [did(T, [["squat", 8, 8]])], T); assert.equal(w[0].day, T); assert.equal(w[0].reps, 8); assert.equal(w[6].day, "2027-01-03"); });
test("the chart always ends today", () => { const d = lastDays([did("2026-12-27", [["squat", 8, 8]]), did(T, [["squat", 5, 5], ["plank", 30, 30]])], T); assert.deepEqual([d.length, d[6].name, d[6].reps, d[5].reps, d[0].reps], [7, "Mon", 5, 8, 0]); });

test("a joint that hurt today is left alone today as well", () => {
  const log = [{ day: "2026-12-28", moves: [{ id: "squat", done: 3, target: 12 }], pain: ["knee"], finished: false }];
  for (const p of [plan({ goal: "lean", level: 1, days: [1, 3, 5] }, log, "2026-12-28"), next({ goal: "lean", level: 1, days: [1, 3, 5] }, log, "2026-12-28")])
    assert.ok(p.moves.length && p.moves.every((m) => !MOVE[m.id].joints.includes("knee")), JSON.stringify(p.moves));
});

test("next is the coming training day, built on what was done today", () => {
  const p = next({ goal: "move", level: 1, days: [1, 3, 5] }, [{ day: "2026-12-28", moves: [], pain: [], finished: true }], "2026-12-28");
  assert.equal(p.day, "2026-12-30");
});
