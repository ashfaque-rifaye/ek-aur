// Reads what has been saved and says what it means, and what to do next. Plain rules, so every sentence can be traced to a number.
import { MOVE, PARTS, between, back, spent, totals, next, resting, JOINTS } from "./plan.js";
import { FIXED } from "./guide.js";

export const SOLID = 10; // good workouts needed before the next level opens
export const RANK = ["Beginner", "Intermediate", "Advanced"];
const real = (log) => log.filter((x) => (x.moves || []).some((m) => m.done > 0));
const minutesOf = (x) => x.mins || spent(x.moves || []);
const sum = (l) => l.reduce((a, b) => a + b, 0);

// This week against the one before it. Outside activities add minutes and days, never reps.
export function compare(log, outside, today) {
  const span = (from, to) => { const l = real(log).filter((x) => { const g = between(x.day, today); return g >= from && g <= to; }), o = outside.filter((x) => { const g = between(x.day, today); return g >= from && g <= to; }); return { reps: totals(l).reps, mins: Math.round(sum(l.map(minutesOf)) + sum(o.map((x) => x.mins || 0))), days: new Set([...l, ...o].map((x) => x.day)).size }; };
  return { now: span(0, 6), before: span(7, 13) };
}
// Reps for each of the last eight weeks, oldest first
export const weeks = (log, today, n = 8) => Array.from({ length: n }, (_, i) => { const k = n - 1 - i, l = real(log).filter((x) => { const g = between(x.day, today); return g >= k * 7 && g < k * 7 + 7; }); return { name: k === 0 ? "Now" : `-${k}`, day: back(today, k * 7), reps: totals(l).reps }; });

// Where the minutes went in the last two weeks. The parts the person's own days should cover come first.
export function balance(log, today, n = 14) {
  const by = {}; for (const x of real(log)) if (between(x.day, today) < n && between(x.day, today) >= 0) for (const m of x.moves) { const p = MOVE[m.id]?.part; if (PARTS[p]) by[p] = (by[p] || 0) + ((m.total ?? m.done) * MOVE[m.id].pace) / 60; }
  return Object.entries(PARTS).map(([part, name]) => ({ part, name, mins: Math.round((by[part] || 0) * 10) / 10 })).sort((a, b) => b.mins - a.mins);
}
// How cleanly each move is done, first time to latest, when the camera watched it
export function forms(log) {
  const by = {}; for (const x of log) for (const m of x.moves || []) if (m.form !== undefined) (by[m.id] ||= []).push(m);
  return Object.entries(by).map(([id, l]) => { const fixes = l.slice(-4).map((m) => m.fix).filter(Boolean), fix = fixes.find((f) => fixes.filter((g) => g === f).length > 1) || ""; return { id, all: l.map((m) => m.form), first: l[0].form, last: l.at(-1).form, fix }; }).sort((a, b) => b.all.length - a.all.length);
}
// A workout counts towards the next level when most of it reached its target
export const solid = (x) => { const m = (x.moves || []).filter((m) => !m.kind); return m.length > 0 && !(x.pain || []).length && m.filter((k) => k.done >= k.target).length / m.length >= 0.6; };
export function journey(me, log) {
  const level = Math.min(3, Math.max(1, me.level || 1)), good = log.filter((x) => solid(x) && x.day >= (me.levelFrom || "")).length;
  return { level, name: RANK[level - 1], next: RANK[level] || null, good: Math.min(good, SOLID), of: SOLID, ready: level < 3 && good >= SOLID };
}
export function excuse(list) {
  const by = {}; for (const x of list) if (x.kind && !["other", "pain"].includes(x.kind)) by[x.kind] = (by[x.kind] || 0) + 1;
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; return top && top[1] > 1 ? { kind: top[0], n: top[1] } : null;
}
// The move that has grown the most since it was first done
export function growth(log) {
  const by = {}; for (const x of log) for (const m of x.moves || []) if (m.done > 0 && !m.kind) (by[m.id] ||= []).push(m.done);
  return Object.entries(by).filter(([, l]) => l.length > 1).map(([id, l]) => ({ id, from: l[0], to: Math.max(...l.slice(-2)) })).filter((x) => x.to > x.from).sort((a, b) => b.to / b.from - a.to / a.from)[0] || null;
}

const FILL = { stretch: ["Stretch", "#/style/stretch", "Loosen up"], cardio: ["Breath", "#/go/q-sweat", "Get out of breath"], core: ["Core", "#/go/q-abs", "Just abs"], back: ["Back", "#/style/pilates", "Open Pilates"], legs: ["Legs", "#/style/strength", "Open Strength"], arms: ["Arms", "#/style/boxing", "Open Boxing"] };
const DODGE = { busy: ["Work is your favourite excuse.", "Desk break takes four minutes. Meetings start later than that.", "#/go/q-desk", "Do the 4 minutes"], tired: ["You say you're tired a lot.", "Then try the calm one before bed. It still counts.", "#/go/q-sleep", "Open Before bed"], bored: ["You get bored.", "So stop doing the same thing. Hit the air instead.", "#/style/boxing", "Try Boxing"], later: ["“Later” is your favourite word.", "Pick a time and let your calendar do the nagging.", "#/set", "Set a reminder"], quit: ["You stop just before the end.", "A shorter workout you finish beats a long one you don't.", "#/go/q-wake", "Take a short one"] };

// What the coach would say, most useful first. Each has a reason with a number in it, and one thing to press.
export function advice({ me, log, excuses = [], outside = [], pains = [], today }) {
  const out = [], done = real(log), last = done.at(-1), gap = last ? between(last.day, today) : null, add = (id, title, why, to, cta) => out.push({ id, title, why, to, cta });
  if (!done.length) { add("first", "Nothing to read yet.", "Do one workout with the camera on and I'll have opinions.", "#/go", "Do the first one"); return out; }
  const sore = [...resting({ sore: [] }, log, today, pains)].filter((p) => JOINTS[p]);
  if (sore.length) add("rest", `Your ${JOINTS[sore[0]].toLowerCase()} is resting.`, "I've taken out every move that loads it. Tell me when it feels fine.", "#/pain/" + sore[0], "How is it now?");
  const j = journey(me, log);
  if (j.ready && !sore.length) add("level", `You're ready for ${j.next}.`, `${SOLID} solid workouts at ${j.name}. This is too easy for you now.`, "level", `Move up to ${j.next}`);
  if (gap >= 4) add("gap", `${gap} days since I saw you.`, "Everything is lighter today. Four minutes and we're friends again.", "#/go/q-wake", "Four minutes");
  const f = forms(log).find((x) => x.fix && x.last < 95);
  if (f) add("form", `${MOVE[f.id].name}: work on ${FIXED[f.fix] || "your form"}.`, `I've corrected this more than once lately. ${f.last}% of your last reps were clean.`, "#/moves/" + f.id, "Practise it");
  if (done.length >= 3 && gap < 4) { const b = balance(log, today), none = ["stretch", "back", "core", "cardio", "legs", "arms"].find((p) => !sore.length && b.find((x) => x.part === p).mins === 0 && !(p === "cardio" && outside.some((o) => between(o.day, today) < 14))); if (none) add("part", `${FILL[none][0]}: nothing in two weeks.`, `You've given ${b[0].name.toLowerCase()} ${Math.max(1, Math.round(b[0].mins))} minutes in that time. Share it around.`, FILL[none][1], FILL[none][2]); }
  const e = excuse(excuses); if (e && DODGE[e.kind]) { const [t, w, to, c] = DODGE[e.kind]; add("excuse", t, `${e.n} times now. ${w}`, to, c); }
  const g = growth(log); if (g) add("grow", `${MOVE[g.id].name}: ${g.from} to ${g.to}.`, "That's what showing up looks like. Next time I'm asking for more.", "#/moves/" + g.id, "See the move");
  const n = next(me, log, today, { pains }); add("next", `Next: ${new Date(n.day + "T12:00").toLocaleDateString("en-IN", { weekday: "long" })}.`, n.moves.slice(0, 3).map((m) => `${MOVE[m.id].name} ${m.target}`).join(", ") + ".", "#/today", "See the plan");
  return out;
}

// ---- heart ----
export const ZONES = [["Easy", 0], ["Warm", 0.6], ["Working", 0.7], ["Hard", 0.8], ["Very hard", 0.9]];
export const topRate = (age) => (age >= 12 && age <= 100 ? Math.round(208 - 0.7 * age) : null); // a common estimate; real people vary by ten beats or more
export const zone = (bpm, age) => { const t = topRate(age); return t ? ZONES.findLastIndex(([, from]) => bpm / t >= from) : null; };
// samples: [seconds, bpm]. Kept small enough to save with the workout.
export function pulse(samples, age) {
  if (samples.length < 5) return null;
  const v = samples.map((s) => s[1]), end = samples.at(-1)[0], step = Math.max(1, Math.ceil(samples.length / 60)), z = topRate(age) ? [0, 0, 0, 0, 0] : null;
  if (z) samples.forEach(([t, b], i) => { z[zone(b, age)] += Math.min(10, (samples[i + 1]?.[0] ?? t) - t); });
  return { avg: Math.round(sum(v) / v.length), max: Math.max(...v), secs: Math.round(end), line: samples.filter((_, i) => i % step === 0).map(([t, b]) => [Math.round(t), b]), ...(z ? { zones: z.map(Math.round) } : {}) };
}
