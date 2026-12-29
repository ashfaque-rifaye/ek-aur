import test from "node:test";
import assert from "node:assert/strict";
import { gentle, resting, energy, plan, streak, totals, week, lastDays, back, between, MOVE, next, session, QUICK, PROGRAMS, JOINTS, badges, burned, calendar, STYLES, LEVELS, KIDS, PLAY, play, minutes, stand_in } from "../app/static/js/plan.js";
const me = { goal: "strong", level: 1, days: [1, 3, 5], sore: [] }; // 28 Dec 2026 is a Monday
const T = "2026-12-28";
const did = (day, moves, extra = {}) => ({ day, moves: moves.map(([id, done, target]) => ({ id, done, target, best: done })), ...extra });
test("dates survive the new year", () => { assert.equal(back("2027-01-01", 1), "2026-12-31"); assert.equal(between("2026-12-30", "2027-01-02"), 3); });
test("first day uses the starting numbers", () => { const p = plan(me, [], T); assert.deepEqual(p.moves.map((m) => [m.id, m.target]), [["squat", 8], ["kneepush", 5], ["bridge", 8], ["plank", 15]]); assert.equal(p.restDay, false); });
test("a finished set grows, a missed one shrinks", () => {
  const log = [did("2026-12-21", [["squat", 8, 8], ["kneepush", 2, 6]]), did("2026-12-23", [["lunge", 6, 6]]), did("2026-12-25", [["bridge", 8, 8]])];
  const p = plan(me, log, T); // fourth session returns to the first list
  assert.equal(p.moves.find((m) => m.id === "squat").target, 9);
  assert.equal(p.moves.find((m) => m.id === "kneepush").target, 4);
});
test("a sore knee removes every knee move for three days", () => {
  const log = [did("2026-12-26", [["squat", 3, 8]], { pain: ["knee"] })];
  const p = plan({ ...me, goal: "lean" }, log, T);
  assert.ok(p.moves.length >= 2); assert.ok(p.moves.every((m) => !MOVE[m.id].joints.includes("knee")));
  assert.deepEqual(plan(me, log, "2026-12-31").resting, []);
});
test("everything sore still leaves something safe", () => { const p = plan({ ...me, sore: Object.keys(JOINTS) }, [], T); assert.ok(p.moves.length && p.moves.every((m) => !MOVE[m.id].joints.length)); });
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

test("whatever hurts, no plan, program, quick session or stretch ever loads it", () => {
  for (const j of Object.keys(JOINTS)) for (const goal of ["strong", "lean", "move", "back"]) for (const program of [null, ...Object.keys(PROGRAMS)]) for (const level of [1, 3]) {
    const who = { goal, level, days: [1], sore: [], mins: 20, program: program && { id: program, from: "2026-12-01" } }, now = { pains: [{ place: j, last: "2026-12-26" }] };
    for (let n = 0; n < 3; n++) { const log = Array.from({ length: n }, (_, i) => did(back(T, 10 - i), [["bridge", 8, 8]])), p = plan(who, log, T, now); assert.ok(p.moves.length >= 2, `${j} ${goal} ${program}`); for (const m of p.all) assert.ok(!MOVE[m.id].joints.includes(j), `${m.id} loads ${j}`); }
    for (const q of Object.values(QUICK)) { const s = session(q.moves, who, [], T, now); assert.ok(s.length >= 2, `${q.name} ${j}`); assert.ok(s.every((m) => !MOVE[m.id].joints.includes(j))); }
  }
});
test("a pain marked as gone comes back into the plan, one that stays keeps resting", () => {
  const log = [did("2026-12-27", [["squat", 3, 8]], { pain: ["knee"] })];
  assert.deepEqual(plan(me, log, T, { pains: [{ place: "knee", last: "2026-12-27", gone: true }] }).resting, []);
  assert.deepEqual(plan(me, log, "2027-01-02", { pains: [{ place: "knee", last: "2027-01-01" }] }).resting, ["knee"]);
});
test("tired days are lighter, quiet homes never jump, short days are short", () => {
  const a = plan(me, [], T), b = plan(me, [], T, { mood: "tired" });
  assert.ok(b.minutes < a.minutes && b.moves.every((m) => m.target <= MOVE[m.id].base[0]));
  for (const goal of ["lean", "strong", "move", "back"]) assert.ok(plan({ ...me, goal, quiet: true, level: 3 }, [], T).all.every((m) => !MOVE[m.id].jump));
  assert.ok(plan({ ...me, mins: 5 }, [], T).minutes < a.minutes); assert.ok(plan({ ...me, mins: 20 }, [], T).minutes > a.minutes);
});
test("every day has a warm-up and a cool-down that are not in the main part", () => { const p = plan(me, [], T); assert.ok(p.warm.length && p.cool.length); assert.equal(new Set(p.all.map((m) => m.id)).size, p.all.length); });
test("extra sessions don't move the plan along", () => { const p = plan(me, [did("2026-12-25", [["crunch", 8, 8]], { extra: true })], T); assert.equal(p.moves[0].id, "squat"); });
test("badges, calendar and energy", () => {
  const log = [did("2026-12-20", [["squat", 60, 60]], { finished: true }), did(T, [["plank", 60, 60], ["squat", 50, 50]])], b = Object.fromEntries(badges(me, log, T).map((x) => [x.id, x.got]));
  assert.ok(b.first && b.hundred && b.minute && b.back && !b.thousand && !b.real);
  const c = calendar(log, T); assert.equal(c.length, 35); assert.equal(c.filter((d) => d.n).length, 2);
  assert.ok(burned([{ id: "squat", done: 20 }], 65) >= 4 && burned([{ id: "squat", done: 20 }], 65) <= 8);
});

test("seven styles, each with three levels that get harder", () => {
  assert.equal(Object.keys(STYLES).length, 7);
  for (const [id, s] of Object.entries(STYLES)) {
    assert.equal(s.levels.length, LEVELS.length); assert.ok(MOVE[s.face], id);
    const work = s.levels.map((r, n) => { assert.ok(r.moves.every((m) => MOVE[m] && MOVE[m].part !== "kids"), id); return session(r.moves, { ...me, sore: [] }, [], T, {}, n, r.sets, s.calm).reduce((a, m) => a + m.sets * m.target * MOVE[m.id].pace, 0); });
    assert.ok(work[0] < work[1] && work[1] < work[2], id + " " + work);
  }
  assert.ok(STYLES.gentle.levels.every((r) => r.moves.every((m) => !MOVE[m].floor && !MOVE[m].jump))); // promised on the card
});
test("a style leaves out what hurts", () => { for (const s of Object.values(STYLES)) for (const r of s.levels) assert.ok(session(r.moves, { ...me, sore: ["knee"] }, [], T, {}, 2, 1).every((m) => !MOVE[m.id].joints.includes("knee"))); });
test("kids only get animal moves, and the numbers grow", () => {
  for (const p of PLAY) assert.ok(p.moves.every((m) => KIDS[m]));
  assert.ok(play(["frog"], 0)[0].target < play(["frog"], 2)[0].target); assert.ok(minutes(play(PLAY[0].moves, 0)) >= 2);
  const { moves } = plan({ ...me, level: 3 }, [], T); assert.ok(!moves.some((m) => MOVE[m.id].part === "kids"));
});

test("the gentler moves leave the sore place alone, and there are always three", () => {
  for (const j of Object.keys(JOINTS)) { const g = gentle(j); assert.ok(g.length >= 2, j + g); for (const id of g) { assert.ok(!MOVE[id].joints.includes(j)); assert.ok(!MOVE[id].jump); } }
  assert.equal(gentle("knee").length, 3); assert.ok(!gentle("knee").includes("crosscrunch"));
});
test("a pain being watched rests that part today, and tomorrow the coach asks first", () => {
  const pains = [{ place: "knee", first: "2026-12-29", last: "2026-12-29", gone: false, watch: true }], who = { sore: [] };
  assert.ok(resting(who, [], "2026-12-29", pains).has("knee")); assert.ok(!resting(who, [], "2026-12-30", pains).has("knee"));
  assert.ok(resting(who, [], "2026-12-30", [{ ...pains[0], watch: undefined }]).has("knee"));
});
test("energy grows with every rep and rounds to the number on the result page", () => {
  const e = (n) => energy([{ id: "squat", total: n }]); assert.ok(e(1) > 0.1 && e(2) > e(1)); assert.equal(burned([{ id: "squat", total: 40 }]), Math.round(e(40)));
});
