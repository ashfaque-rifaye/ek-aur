// Decides each day's workout. Ordinary rules, so anyone can see why a number changed.

export const MOVE = {
  squat: { name: "Squat", say: "squats", unit: "reps", joints: ["knee"], works: "Thighs and glutes", pace: 3 },
  lunge: { name: "Lunge", say: "lunges", unit: "reps", joints: ["knee"], works: "Thighs, glutes and balance", pace: 3.4 },
  pushup: { name: "Push-up", say: "push-ups", unit: "reps", joints: ["shoulder", "wrist"], works: "Chest, shoulders and arms", pace: 3 },
  bridge: { name: "Glute bridge", say: "bridges", unit: "reps", joints: [], works: "Glutes and lower back", pace: 3 },
  jack: { name: "Jumping jack", say: "jumping jacks", unit: "reps", joints: ["knee", "shoulder"], works: "Whole body and breath", pace: 1.2 },
  knees: { name: "High knees", say: "high knees", unit: "reps", joints: ["knee"], works: "Legs, core and breath", pace: .7 },
  plank: { name: "Plank", say: "plank", unit: "seconds", joints: ["shoulder", "wrist", "back"], works: "Core and shoulders", pace: 1 },
};

// starting reps (or seconds) for level 1, 2 and 3
const BASE = { squat: [8, 12, 18], lunge: [6, 10, 14], pushup: [4, 8, 14], bridge: [8, 12, 18], jack: [12, 20, 30], knees: [16, 24, 40], plank: [15, 25, 45] };
const DAYS = {
  strong: [["squat", "pushup", "bridge", "plank"], ["lunge", "pushup", "plank", "bridge"], ["squat", "bridge", "pushup", "lunge"]],
  lean: [["jack", "squat", "knees", "plank"], ["knees", "lunge", "jack", "bridge"], ["jack", "pushup", "knees", "squat"]],
  move: [["squat", "bridge", "jack"], ["lunge", "plank", "bridge"], ["jack", "squat", "plank"]],
};
const SWAP = ["bridge", "squat", "plank", "pushup", "jack", "lunge", "knees"];

export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const back = (key, n) => { const [y, m, d] = key.split("-").map(Number); return day(new Date(y, m - 1, d - n)); };
export const between = (a, b) => Math.round((Date.parse(b + "T12:00Z") - Date.parse(a + "T12:00Z")) / 864e5);
const weekday = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d).getDay(); };

// me: { goal, level, days: [0-6], sore: [joints] }   log: [{ day, moves: [{ id, done, target }], pain: [joints], finished }]
export function plan(me, log, today) {
  const past = log.filter((x) => x.day < today).sort((a, b) => (a.day < b.day ? -1 : 1));
  const last = past.at(-1), gap = last ? between(last.day, today) : 0;
  // a joint that hurt in the last 3 days is left alone, and so is anything the person told us about
  const rest = new Set([...(me.sore || []), ...log.filter((x) => x.day <= today && between(x.day, today) <= 3).flatMap((x) => x.pain || [])]);
  const ok = (id) => !MOVE[id].joints.some((j) => rest.has(j));
  const list = DAYS[me.goal] || DAYS.move;
  const picked = [];
  for (const id of list[past.length % list.length]) {
    const use = ok(id) ? id : SWAP.find((s) => ok(s) && !picked.includes(s) && !list[past.length % list.length].includes(s));
    if (use && !picked.includes(use)) picked.push(use);
  }
  const back2 = gap >= 4;
  const moves = picked.map((id) => {
    const mine = past.flatMap((x) => x.moves.filter((m) => m.id === id));
    const m = mine.at(-1), step = MOVE[id].unit === "seconds" ? 5 : id === "knees" || id === "jack" ? 4 : 1;
    let target = BASE[id][(me.level || 1) - 1], why = "Your starting point";
    if (m) {
      if (m.done >= m.target) { target = m.target + step; why = `You finished ${m.target}, so ${step} more`; }
      else { target = Math.max(Math.ceil(BASE[id][0] * .6), Math.round((m.done + m.target) / 2)); why = target < m.target ? `You did ${m.done} of ${m.target}, so a little less` : "Same again"; }
      if (back2) { target = Math.max(Math.ceil(BASE[id][0] * .6), Math.round(target * .7)); why = `Lighter after ${gap} days off`; }
    }
    target = Math.min(target, BASE[id][2] * 3);
    return { id, target, sets: (me.level || 1) > 1 ? 3 : 2, why };
  });
  const secs = moves.reduce((s, m) => s + m.sets * (m.target * MOVE[m.id].pace + 30), 0);
  return { day: today, moves, minutes: Math.max(4, Math.round(secs / 60)), restDay: !(me.days || [1, 3, 5]).includes(weekday(today)), comeback: back2, gap, resting: [...rest] };
}

// The next training day after today, planned from everything done so far.
export function next(me, log, today) {
  for (let i = 1; i <= 7; i++) { const p = plan(me, log, back(today, -i)); if (!p.restDay) return p; }
  return plan(me, log, back(today, -1));
}

// Days in a row that were kept. Planned rest days don't break it, and today only counts once it is done.
export function streak(me, log, today) {
  const done = new Set(log.filter((x) => x.moves?.some((m) => m.done > 0)).map((x) => x.day));
  const plan = new Set(me.days || [1, 3, 5]);
  let n = done.has(today) ? 1 : 0;
  for (let i = 1; i < 730; i++) {
    const k = back(today, i);
    if (done.has(k)) n++;
    else if (plan.has(weekday(k))) break;
  }
  return n;
}

export function totals(log) {
  const by = {}, best = {};
  for (const x of log) for (const m of x.moves || []) { by[m.id] = (by[m.id] || 0) + (m.total ?? m.done); best[m.id] = Math.max(best[m.id] || 0, m.best || 0); }
  const reps = Object.entries(by).reduce((s, [id, n]) => s + (MOVE[id].unit === "reps" ? n : 0), 0);
  return { by, best, reps, days: new Set(log.filter((x) => x.moves?.some((m) => m.done > 0)).map((x) => x.day)).size };
}

export function lastDays(log, today, n = 7) {
  return Array.from({ length: n }, (_, i) => {
    const k = back(today, n - 1 - i), x = log.filter((l) => l.day === k).flatMap((l) => l.moves || []);
    return { day: k, name: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][weekday(k)], reps: x.reduce((s, m) => s + (MOVE[m.id].unit === "reps" ? m.total ?? m.done : 0), 0) };
  });
}

export function week(me, log, today) {
  const start = back(today, (weekday(today) + 6) % 7); // Monday
  return Array.from({ length: 7 }, (_, i) => {
    const k = back(start, -i), x = log.find((l) => l.day === k && l.moves?.some((m) => m.done > 0));
    return { day: k, reps: x ? x.moves.reduce((s, m) => s + (MOVE[m.id].unit === "reps" ? m.total ?? m.done : 0), 0) : 0, done: !!x, planned: (me.days || [1, 3, 5]).includes(weekday(k)), today: k === today, future: k > today };
  });
}
