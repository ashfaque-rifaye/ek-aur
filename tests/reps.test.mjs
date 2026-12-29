import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Counter, MOVES, framing } from "../app/static/js/reps.js";
const films = JSON.parse(readFileSync(new URL("./points.json", import.meta.url)));
const pts = (row) => row.map(([x, y, visibility]) => ({ x, y, visibility }));
function run(film, as) {
  const c = new Counter(as); let seen = 0, wrong = 0; const tips = [];
  film.frames.forEach((f, i) => { const r = c.see(pts(f), film.shape, (i * 1000) / film.fps); if (r.visible) seen++; if (r.wrongWay) wrong++; if (r.tip) tips.push(r.tip); });
  return { count: c.count, held: c.held / 1000, seen: seen / film.frames.length, wrong, tips };
}
const per = { lunge: 2, knees: 2, sidelunge: 2, crosscrunch: 2, buttkick: 2, punch: 2, sidebend: 2, climber: 2, bicycle: 2, birddog: 2, swim: 2 };
for (const f of films) {
  const id = f.move.replace("_wrong", "");
  if (!MOVES[id] || MOVES[id].hold || f.move === "pushup_wrong") continue; // that film only tests the form tip
  test(`${f.move} at ${f.yaw}° x${f.speed}`, () => { const r = run(f, id); assert.equal(r.count, f.reps * (per[id] || 1), JSON.stringify(r)); });
}
for (const f of films.filter((x) => x.move === "plank")) test(`plank held at ${f.yaw}°`, () => { const r = run(f, "plank"), secs = f.frames.length / f.fps; assert.ok(r.held > secs - 2 && r.held <= secs, `${r.held} of ${secs}`); });
for (const f of films.filter((x) => ["cobra", "child", "dog", "fold", "warrior", "tree", "chair", "triangle", "hundred", "teaser"].includes(x.move))) test(`${f.move} is held`, () => { const r = run(f, f.move), secs = f.frames.length / f.fps; assert.ok(r.held > secs * .5 && r.held <= secs, `${r.held} of ${secs}`); });
for (const f of films.filter((x) => ["idle", "wave", "talk"].includes(x.move))) for (const id of Object.keys(MOVES)) test(`${f.move} is not a ${id}`, () => assert.equal(run(f, id).count, 0));
test("standing is not a push-up", () => { const r = run(films.find((x) => x.move === "squat"), "pushup"); assert.equal(r.count, 0); assert.ok(r.wrong > 0); });
test("sagging hips are pointed out, straight ones are not", () => { assert.ok(run(films.find((x) => x.move === "pushup_wrong"), "pushup").tips.includes("hips-low")); assert.deepEqual(run(films.find((x) => x.move === "pushup" && x.yaw === 90), "pushup").tips, []); });
test("losing the person never counts", () => { const c = new Counter("squat"); for (let i = 0; i < 50; i++) c.see(i % 2 ? null : pts(films[0].frames[0]), .75, i * 66); assert.equal(c.count, 0); });
test("half squats are not counted, and are called out", () => {
  const f = films.find((x) => x.move === "squat" && x.yaw === 60 && x.speed === 1), c = new Counter("squat"); let almost = 0;
  const a = f.frames[15], b = f.frames[15 + 18]; // standing, and at the bottom
  for (let i = 0; i < 150; i++) { const d = .55 * (.5 - .5 * Math.cos(i / 8)); if (c.see(pts(a.map((p, j) => [p[0] + (b[j][0] - p[0]) * d, p[1] + (b[j][1] - p[1]) * d, 1])), .75, i * 66).almost) almost++; }
  assert.equal(c.count, 0); assert.ok(almost >= 2);
});
test("framing", () => { assert.equal(framing(null), "none"); assert.equal(framing(pts(films[0].frames[0]), false), "good"); });

test("one bad camera reading doesn't restart a hold", () => {
  const f = films.find((x) => x.move === "warrior"), c = new Counter("warrior");
  f.frames.forEach((r, i) => { const q = pts(r); if (i % 12 === 5) for (const w of [15, 16]) q[w] = { ...q[w], y: q[w].y + 0.4 }; c.see(q, f.shape, (i * 1000) / f.fps); });
  assert.ok(c.held / 1000 > (f.frames.length / f.fps) * 0.4, `${c.held / 1000}`);
});
