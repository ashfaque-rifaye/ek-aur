import test from "node:test";
import assert from "node:assert/strict";
import { compare, weeks, balance, forms, journey, advice, excuse, growth, zone, topRate, pulse, SOLID } from "../app/static/js/insights.js";
import { table, tcx, gpx, csv, Apple, write, open, kind } from "../app/static/js/apps.js";
import { read } from "../app/static/js/heart.js";
import { back, MOVE } from "../app/static/js/plan.js";
import { deflateRawSync } from "node:zlib";
const T = "2026-12-28", me = { goal: "strong", level: 1, days: [1, 3, 5], sore: [] };
const did = (n, moves, extra = {}) => ({ day: back(T, n), at: Date.parse(back(T, n) + "T08:00"), mins: 10, finished: true, pain: [], moves: moves.map(([id, done, target, o]) => ({ id, done, target, total: done, best: done, ...o })), ...extra });
const ids = (o) => advice({ me, log: [], today: T, ...o }).map((a) => a.id);

test("this week is set against the one before, and other apps add minutes but never reps", () => {
  const c = compare([did(1, [["squat", 10, 10]]), did(6, [["squat", 5, 5]]), did(7, [["squat", 9, 9]])], [{ day: back(T, 2), mins: 30 }], T);
  assert.deepEqual(c.now, { reps: 15, mins: 50, days: 3 }); assert.deepEqual(c.before, { reps: 9, mins: 10, days: 1 });
  const w = weeks([did(0, [["squat", 4, 4]]), did(8, [["squat", 6, 6]])], T); assert.deepEqual([w.length, w[7].reps, w[6].reps, w[7].name], [8, 4, 6, "Now"]);
});
test("body balance counts every part, even the forgotten ones", () => { const b = balance([did(1, [["squat", 20, 20]]), did(30, [["plank", 60, 60]])], T); assert.equal(b[0].part, "legs"); assert.equal(b[0].mins, 1); assert.equal(b.find((x) => x.part === "core").mins, 0); });
test("the coach says rest before anything else when something hurts", () => assert.equal(ids({ log: [did(1, [["squat", 8, 8]], { pain: ["knee"] })] })[0], "rest"));
test("ten solid workouts open the next level, nine don't, and moving up starts again", () => {
  const log = Array.from({ length: SOLID }, (_, i) => did(i, [["squat", 8, 8], ["plank", 15, 15]]));
  assert.ok(journey(me, log).ready); assert.ok(!journey(me, log.slice(1)).ready); assert.equal(ids({ log })[0], "level");
  assert.equal(journey({ ...me, level: 2, levelFrom: T }, log).good, 1); assert.equal(journey({ ...me, level: 3 }, log).next, null);
  assert.equal(journey(me, log.map((x) => ({ ...x, moves: [{ id: "squat", done: 2, target: 8 }] }))).good, 0);
});
test("a mistake is only brought up when it happens more than once", () => {
  const bad = { form: 70, fix: "low" }, one = [did(3, [["squat", 8, 8, bad]]), did(1, [["squat", 8, 8, { form: 100, fix: "" }]])];
  assert.ok(!ids({ log: one }).includes("form")); assert.ok(ids({ log: [...one, did(0, [["squat", 8, 8, bad]])] }).includes("form")); assert.deepEqual(forms(one)[0].all, [70, 100]);
});
test("a gap, a favourite excuse, a neglected part and growth are all noticed", () => {
  assert.equal(ids({ log: [did(6, [["squat", 8, 8]])] })[0], "gap");
  assert.ok(ids({ log: [did(1, [["squat", 8, 8]])], excuses: [{ kind: "busy" }, { kind: "busy" }] }).includes("excuse")); assert.equal(excuse([{ kind: "pain" }, { kind: "pain" }]), null);
  assert.ok(ids({ log: [did(1, [["squat", 8, 8]]), did(2, [["squat", 8, 8]]), did(3, [["squat", 8, 8]])] }).includes("part"));
  assert.deepEqual(growth([did(5, [["squat", 8, 8]]), did(1, [["squat", 12, 12]])]), { id: "squat", from: 8, to: 12 });
});
test("nobody is left without a next step, and every step goes somewhere real", () => {
  for (const log of [[], [did(0, [["plank", 10, 15]])], [did(20, [["squat", 1, 8]])]]) { const a = advice({ me, log, today: T, excuses: ["busy", "tired", "bored", "later", "quit"].flatMap((k) => [{ kind: k }]) }); assert.ok(a.length); for (const x of a) assert.ok(x.title && x.why && x.cta && /^(level|#\/(go|today|set|moves\/\w+|style\/\w+|pain\/\w+|go\/q-\w+))$/.test(x.to), x.to); }
});
test("heart zones need an age, and a workout's pulse stays small", () => {
  assert.equal(zone(150, undefined), null); assert.equal(topRate(40), 180); assert.deepEqual([80, 110, 130, 150, 170].map((b) => zone(b, 40)), [0, 1, 2, 3, 4]);
  const p = pulse(Array.from({ length: 600 }, (_, i) => [i * 2, 100 + (i % 50)]), 40); assert.ok(p.line.length <= 60); assert.equal(p.max, 149); assert.equal(p.zones.reduce((a, b) => a + b), 1198); assert.equal(pulse([[0, 90]], 40), null);
});
test("heart rate messages of one and two bytes", () => { const v = (...b) => new DataView(Uint8Array.from(b).buffer); assert.equal(read(v(0, 72)), 72); assert.equal(read(v(0x10, 141, 3, 2)), 141); assert.equal(read(v(1, 44, 1)), 300); });
test("Strava's list, with commas inside quotes and two distance columns", () => {
  const a = table('Activity ID,Activity Date,Activity Name,Activity Type,Elapsed Time,Distance,Average Heart Rate,Calories,Distance\n1,"Dec 27, 2026, 6:30:00 AM","Morning, slow",Run,1800,"5.02",151.4,320,5020\n2,bad\n');
  assert.equal(a.length, 1); assert.deepEqual([a[0].kind, a[0].mins, a[0].km, a[0].hr, a[0].kcal, a[0].from], ["Run", 30, 5.02, 151, 320, "Strava"]); assert.equal(a[0].at, Date.UTC(2026, 11, 27, 6, 30)); assert.equal(csv('a,"b ""c"""\n')[0][1], 'b "c"');
});
test("Garmin's list", () => { const a = table('Activity Type,Date,Favorite,Title,Distance,Calories,Time,Avg HR,Max HR\nCycling,2026-12-26 18:05:11,false,Ride,"21.40","1,040",01:02:30,132,160\n'); assert.deepEqual([a[0].kind, a[0].mins, a[0].km, a[0].kcal, a[0].day, a[0].from], ["Ride", 63, 21.4, 1040, "2026-12-26", "Garmin"]); assert.deepEqual(table("name,age\nx,3\n"), []); });
test("a GPX track gives time, distance and heart rate", () => { const a = gpx('<gpx><trk><type>walking</type><trkseg><trkpt lat="19.0" lon="72.8"><time>2026-12-27T01:00:00Z</time><extensions><gpxtpx:hr>90</gpxtpx:hr></extensions></trkpt><trkpt lat="19.01" lon="72.8"><time>2026-12-27T01:15:00Z</time><extensions><gpxtpx:hr>110</gpxtpx:hr></extensions></trkpt></trkseg></trk></gpx>'); assert.deepEqual([a[0].kind, a[0].mins, a[0].km, a[0].hr], ["Walk", 15, 1.11, 100]); });
test("a workout written out can be read back in", () => {
  const x = { ...did(0, [["squat", 8, 8]]), hr: { avg: 131, max: 158, line: [[0, 100], [300, 158]] } }, t = write(x, 61.4, "Squat 8 & more"), a = tcx(t);
  assert.ok(t.includes("8 &amp; more")); assert.deepEqual([a.length, a[0].mins, a[0].hr, a[0].kcal], [1, 10, 131, 61]); assert.equal(a[0].at, x.at - 600000); assert.ok(write({ ...x, hr: undefined }, 5, "").match(/<Trackpoint>/g).length === 2);
});
const APPLE = `<?xml version="1.0"?><HealthData><Record type="HKQuantityTypeIdentifierStepCount" sourceName="Phone" startDate="2026-12-27 09:00:00 +0530" value="3000"/><Record type="HKQuantityTypeIdentifierStepCount" sourceName="Watch" startDate="2026-12-27 09:00:00 +0530" value="3400"/><Record type="HKQuantityTypeIdentifierStepCount" sourceName="Phone" startDate="2026-12-27 19:00:00 +0530" value="1000"/><Record type="HKQuantityTypeIdentifierStepCount" sourceName="Phone" startDate="2020-01-01 09:00:00 +0530" value="99"/><Record type="HKQuantityTypeIdentifierRestingHeartRate" sourceName="Watch" startDate="2026-12-27 09:00:00 +0530" value="61.6"/><Workout workoutActivityType="HKWorkoutActivityTypeYoga" duration="31.5" durationUnit="min" sourceName="Watch" startDate="2026-12-27 07:10:00 +0530"><X/></Workout></HealthData>`;
test("Apple's export in tiny pieces: steps are not counted twice, old days are dropped", () => {
  const a = new Apple("2026-10-01"); for (let i = 0; i < APPLE.length; i += 7) a.feed(APPLE.slice(i, i + 7)); const r = a.end();
  assert.deepEqual(r.steps, { "2026-12-27": 4000 }); assert.deepEqual(r.calm, { "2026-12-27": 62 }); assert.deepEqual([r.acts.length, r.acts[0].kind, r.acts[0].mins, r.acts[0].day], [1, "Yoga", 32, "2026-12-27"]); assert.equal(r.acts[0].at, Date.UTC(2026, 11, 27, 1, 40));
});
const zip = (...files) => { let at = 0; const parts = [], dir = []; for (const [name, body] of files) { const [l, c] = entry(name, body, at); parts.push(l); dir.push(c); at += l.length; } const c = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50); e.writeUInt32LE(c.length, 12); e.writeUInt32LE(at, 16); return new File([...parts, c, e], "x.zip"); };
const entry = (name, body, from) => { const d = deflateRawSync(Buffer.from(body)), n = Buffer.from(name), h = Buffer.alloc(30), c = Buffer.alloc(46); h.writeUInt32LE(0x04034b50); h.writeUInt16LE(8, 8); h.writeUInt32LE(d.length, 18); h.writeUInt16LE(n.length, 26); c.writeUInt32LE(0x02014b50); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(from, 42); return [Buffer.concat([h, n, d]), Buffer.concat([c, n])]; };
test("a zip straight from the phone opens, a wrong file is refused kindly", async () => {
  assert.equal((await open(zip(["apple_health_export/workout-routes/route.gpx", "<gpx></gpx>"], ["apple_health_export/export_cda.xml", "<x/>"], ["apple_health_export/export.xml", APPLE]), "2026-10-01")).steps["2026-12-27"], 4000);
  await assert.rejects(open(zip(["notes.txt", "hi"]), "2026-10-01"), /no workouts/); await assert.rejects(open(new File(["x"], "a.pdf"), "2026-10-01"), /I can read/); await assert.rejects(open(new File(["not a zip"], "a.zip"), "2026-10-01"), /no workouts/);
});
test("activity names from other apps are simplified", () => assert.deepEqual(["TraditionalStrengthTraining", "VirtualRide", "Hike", "Kitesurf"].map(kind), ["Workout", "Ride", "Hike", "Activity"]));
