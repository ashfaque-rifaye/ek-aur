// Decides each day's workout. Ordinary rules, so anyone can see why a number changed.

// joints: what the move loads. base: starting reps (or seconds) for level 1, 2 and 3. jump: noisy for the neighbours. floor: needs a mat.
const M = (name, say, part, works, joints, pace, base, o = {}) => ({ name, say, part, works, joints, pace, base, unit: o.hold ? "seconds" : "reps", ...o });
export const MOVE = {
  squat: M("Squat", "squats", "legs", "Thighs and glutes", ["knee"], 3, [8, 12, 18]),
  sumo: M("Sumo squat", "sumo squats", "legs", "Inner thighs and glutes", ["knee", "hip"], 3, [8, 12, 18]),
  lunge: M("Lunge", "lunges", "legs", "Thighs, glutes and balance", ["knee", "ankle"], 3.4, [6, 10, 14]),
  sidelunge: M("Side lunge", "side lunges", "legs", "Hips and inner thighs", ["knee", "hip"], 3.4, [6, 10, 14]),
  calf: M("Calf raise", "calf raises", "legs", "Calves and ankles", ["ankle"], 2, [12, 18, 25]),
  bridge: M("Glute bridge", "bridges", "back", "Glutes and lower back", [], 3, [8, 12, 18], { floor: true }),
  pushup: M("Push-up", "push-ups", "arms", "Chest, shoulders and arms", ["shoulder", "wrist", "elbow"], 3, [4, 8, 14], { floor: true }),
  kneepush: M("Knee push-up", "knee push-ups", "arms", "Chest and arms, gentler start", ["shoulder", "wrist", "elbow", "knee"], 3, [5, 10, 16], { floor: true }),
  punch: M("Boxing punches", "punches", "arms", "Shoulders, arms and breath", ["shoulder", "elbow"], 0.65, [20, 30, 50]),
  superman: M("Superman", "supermans", "back", "Whole back", ["back", "neck"], 3, [6, 10, 15], { floor: true }),
  birddog: M("Bird dog", "bird dogs", "back", "Back, balance and core", ["wrist", "knee"], 3.4, [6, 10, 14], { floor: true }),
  plank: M("Plank", "plank", "core", "Core and shoulders", ["shoulder", "back", "elbow"], 1, [15, 25, 45], { hold: true, floor: true }),
  crunch: M("Crunch", "crunches", "core", "Front of the stomach", ["neck", "back"], 2.6, [8, 14, 20], { floor: true }),
  legraise: M("Leg raise", "leg raises", "core", "Lower stomach", ["back", "hip"], 3.2, [6, 10, 15], { floor: true }),
  bicycle: M("Bicycle crunch", "bicycles", "core", "Sides of the stomach", ["neck", "back"], 1.1, [12, 20, 30], { floor: true }),
  crosscrunch: M("Knee to elbow", "knee to elbows", "core", "Stomach, standing up", [], 2, [10, 16, 24]),
  climber: M("Mountain climber", "mountain climbers", "cardio", "Core, shoulders and breath", ["wrist", "shoulder", "knee"], 0.7, [16, 24, 40], { floor: true }),
  jack: M("Jumping jack", "jumping jacks", "cardio", "Whole body and breath", ["knee", "shoulder", "ankle"], 1.2, [12, 20, 30], { jump: true }),
  knees: M("High knees", "high knees", "cardio", "Legs, core and breath", ["knee", "ankle"], 0.7, [16, 24, 40], { jump: true }),
  buttkick: M("Butt kicks", "butt kicks", "cardio", "Back of the legs and breath", ["knee", "ankle"], 0.6, [16, 24, 40], { jump: true }),
  jumpsquat: M("Jump squat", "jump squats", "cardio", "Power in the legs", ["knee", "ankle", "back"], 2.4, [5, 8, 12], { jump: true }),
  armcircle: M("Arm circles", "arm circles", "stretch", "Wakes up the shoulders", [], 2.2, [8, 10, 12]),
  sidebend: M("Side bend", "side bends", "stretch", "Waist and ribs", [], 3, [6, 8, 10]),
  catcow: M("Cat and cow", "cat cows", "stretch", "Loosens the whole back", ["wrist", "knee"], 3.6, [6, 8, 10], { floor: true }),
  fold: M("Forward fold", "forward fold", "stretch", "Back of the legs", ["back"], 1, [15, 20, 30], { hold: true }),
  cobra: M("Cobra", "cobra", "stretch", "Opens the chest and stomach", ["back", "wrist"], 1, [15, 20, 30], { hold: true, floor: true }),
  dog: M("Downward dog", "downward dog", "stretch", "Calves, back and shoulders", ["wrist", "shoulder"], 1, [15, 20, 30], { hold: true, floor: true }),
  child: M("Child's pose", "child's pose", "stretch", "Rests the back", ["knee"], 1, [20, 25, 30], { hold: true, floor: true }),
  warrior: M("Warrior", "warrior", "yoga", "Legs, hips and focus", ["knee", "hip"], 1, [15, 25, 40], { hold: true }),
  tree: M("Tree", "tree", "yoga", "Balance and ankles", ["ankle"], 1, [10, 20, 40], { hold: true }),
  chair: M("Chair", "chair", "yoga", "Thighs and back", ["knee"], 1, [10, 20, 40], { hold: true }),
  triangle: M("Triangle", "triangle", "yoga", "Hips, waist and hamstrings", ["back", "hip"], 1, [15, 25, 40], { hold: true }),
  hundred: M("The hundred", "the hundred", "pilates", "Deep stomach and breath", ["neck", "back"], 1, [15, 30, 50], { hold: true, floor: true }),
  rollup: M("Roll-up", "roll-ups", "pilates", "Stomach, one bone at a time", ["back", "neck"], 5, [4, 6, 10], { floor: true }),
  swim: M("Swimming", "swims", "pilates", "Whole back, shoulders and seat", ["back", "neck"], 1.2, [10, 20, 36], { floor: true }),
  teaser: M("Teaser", "teaser", "pilates", "Everything at once", ["back", "hip", "neck"], 1, [5, 12, 25], { hold: true, floor: true }),
  star: M("Star jump", "star jumps", "kids", "Whole body", ["knee", "ankle"], 2.4, [5, 8, 12], { jump: true }),
  frog: M("Frog hop", "frog hops", "kids", "Legs and giggles", ["knee", "ankle"], 2.4, [5, 8, 12], { jump: true }),
};
export const PARTS = { legs: "Legs", arms: "Arms", back: "Back", core: "Core", cardio: "Breath", stretch: "Stretch", yoga: "Yoga", pilates: "Pilates" };
export const JOINTS = { knee: "Knee", back: "Back", shoulder: "Shoulder", wrist: "Wrist", neck: "Neck", ankle: "Ankle", hip: "Hip", elbow: "Elbow" };
const OWN = new Set(["stretch", "yoga", "pilates", "kids"]); // never used to fill a gap in somebody's strength plan
const FAST = new Set(["swim", "jack", "knees", "buttkick", "punch", "climber", "bicycle"]);
const stepFor = (id) => (MOVE[id].unit === "seconds" ? 5 : FAST.has(id) ? 4 : 1);

const DAYS = {
  strong: [["squat", "pushup", "bridge", "plank", "calf"], ["lunge", "superman", "crunch", "kneepush", "sumo"], ["sumo", "pushup", "birddog", "legraise", "squat"]],
  lean: [["jack", "squat", "climber", "plank", "punch"], ["buttkick", "lunge", "punch", "bicycle", "squat"], ["knees", "sumo", "jumpsquat", "crosscrunch", "pushup"]],
  move: [["squat", "bridge", "crosscrunch", "birddog", "calf"], ["sumo", "kneepush", "punch", "calf", "bridge"], ["sidelunge", "bridge", "birddog", "crosscrunch", "squat"]],
  back: [["bridge", "birddog", "crosscrunch", "superman", "calf"], ["birddog", "squat", "bridge", "plank", "sumo"], ["superman", "bridge", "sidelunge", "birddog", "crosscrunch"]],
};
// Twelve sessions, four weeks. The numbers still grow by the same rules.
export const PROGRAMS = {
  pushup: { name: "My first push-up", about: "From the knees to the real thing.", who: "arjun", days: [["kneepush", "plank", "superman", "squat", "crunch"], ["kneepush", "birddog", "plank", "bridge", "punch"], ["pushup", "kneepush", "superman", "plank", "sumo"]] },
  legs: { name: "Stairs without drama", about: "Strong legs, steady knees.", who: "tara", days: [["squat", "bridge", "calf", "sidelunge", "plank"], ["sumo", "lunge", "calf", "bridge", "crunch"], ["lunge", "squat", "sidelunge", "calf", "birddog"]] },
  desk: { name: "I sit all day", about: "Undo eight hours of chair.", who: "arjun", days: [["bridge", "birddog", "superman", "squat", "crosscrunch"], ["birddog", "sumo", "bridge", "punch", "calf"], ["superman", "sidelunge", "birddog", "bridge", "plank"]] },
  quiet: { name: "Don't wake the neighbours", about: "Out of breath, zero jumping.", who: "tara", days: [["punch", "squat", "climber", "crosscrunch", "sumo"], ["climber", "lunge", "punch", "bicycle", "squat"], ["crosscrunch", "sidelunge", "punch", "climber", "bridge"]] },
};
// One-off sessions. Numbers are for level 1 and grow with the level.
export const QUICK = {
  wake: { name: "Wake me up", mins: 4, moves: ["armcircle", "sidebend", "crosscrunch", "squat"] },
  desk: { name: "Desk break", mins: 4, moves: ["armcircle", "sidebend", "calf", "fold"] },
  abs: { name: "Just abs", mins: 6, moves: ["crunch", "legraise", "bicycle", "plank"] },
  sweat: { name: "Sweat, fast", mins: 6, moves: ["jack", "punch", "knees", "jumpsquat"] },
  sleep: { name: "Before bed", mins: 5, moves: ["catcow", "child", "cobra", "dog", "fold"] },
};
// Every style has a way in, a middle and a hard end. level: which of the three numbers of a move is used.
const R = (name, about, sets, ...moves) => ({ name, about, sets, moves });
export const LEVELS = ["Beginner", "Intermediate", "Advanced"];
export const STYLES = {
  strength: { name: "Strength", about: "Legs, arms, core. No weights but you.", face: "squat", levels: [R("Start here", "Slow, simple, solid", 1, "squat", "kneepush", "bridge", "birddog", "plank"), R("Getting strong", "Two rounds of the real thing", 2, "lunge", "pushup", "sumo", "superman", "plank"), R("No mercy", "Three rounds, long planks", 3, "jumpsquat", "pushup", "lunge", "legraise", "climber", "plank")] },
  cardio: { name: "Cardio", about: "Out of breath, in a good way.", face: "jack", levels: [R("Warm engine", "No jumping at all", 1, "punch", "crosscrunch", "squat", "calf"), R("Sweat properly", "Two quick rounds", 2, "jack", "buttkick", "punch", "climber"), R("Full throttle", "Three rounds, few breaks", 3, "knees", "jumpsquat", "jack", "climber", "buttkick")] },
  boxing: { name: "Boxing", about: "Hit the air. It had it coming.", face: "punch", levels: [R("First round", "Learn the punch", 1, "punch", "squat", "crosscrunch"), R("Three rounds", "Hands and feet", 2, "punch", "jack", "lunge", "crosscrunch"), R("Title fight", "Everything you have", 3, "punch", "jumpsquat", "climber", "pushup", "bicycle")] },
  yoga: { name: "Yoga", about: "Hold still. It is harder than it looks.", face: "tree", calm: true, levels: [R("First flow", "Easy shapes, slow breath", 1, "catcow", "cobra", "tree", "fold", "child"), R("Stand strong", "Standing shapes and balance", 1, "dog", "warrior", "triangle", "tree", "chair", "child"), R("Long holds", "Two rounds, forty seconds at the longest", 2, "chair", "warrior", "triangle", "tree", "dog", "teaser", "child")] },
  pilates: { name: "Pilates", about: "Small moves, deep burn.", face: "teaser", calm: true, levels: [R("Find your core", "Wake up the middle", 1, "bridge", "crunch", "birddog", "catcow"), R("The classics", "Straight from the mat", 1, "hundred", "rollup", "swim", "bicycle", "bridge"), R("Full mat", "Two rounds, and the teaser", 2, "hundred", "rollup", "teaser", "legraise", "swim", "plank")] },
  stretch: { name: "Stretch", about: "For everything that feels tight.", face: "cobra", calm: true, levels: [R("Loosen up", "Standing, three minutes", 1, "armcircle", "sidebend", "fold"), R("Head to toe", "Down on the floor", 1, "catcow", "cobra", "dog", "child", "fold"), R("Deep and slow", "Longer holds", 1, "sidelunge", "dog", "triangle", "cobra", "fold", "child")] },
  gentle: { name: "Gentle", about: "On your feet, no floor, no jumping. Good at seventy too.", face: "armcircle", calm: true, levels: [R("Easy does it", "Hold a chair if you like", 1, "armcircle", "sidebend", "calf", "crosscrunch"), R("A little more", "Adds sitting and standing", 1, "armcircle", "squat", "calf", "sidebend", "crosscrunch"), R("Steady legs", "Balance and strength", 2, "squat", "calf", "sidelunge", "tree", "crosscrunch")] },
};
// Kids play animals with Mini. The body does the same thing, the name is more fun, and nobody is corrected or scored.
export const KIDS = { frog: ["Frog", "hops"], star: ["Star", "jumps"], armcircle: ["Butterfly", "flaps"], tree: ["Flamingo", "seconds"], knees: ["Horse", "steps"], catcow: ["Cat", "stretches"], cobra: ["Snake", "seconds"], dog: ["Puppy", "seconds"], child: ["Turtle", "seconds"], superman: ["Superhero", "flights"] };
export const PLAY = [R("Jungle walk", "Easy. For the smallest", 1, "armcircle", "catcow", "cobra", "tree", "child"), R("Jump around", "Medium. Lots of hopping", 1, "frog", "star", "armcircle", "knees", "dog"), R("Superhero school", "Hard. For big kids", 2, "superman", "star", "frog", "knees", "tree", "child")];
const SMALL = { reps: [4, 6, 8], seconds: [5, 8, 12] };
export const play = (ids, L = 0, sets = 1) => ids.map((id) => ({ id, target: id === "knees" ? [10, 16, 24][L] : SMALL[MOVE[id].unit][L], sets, why: "", calm: true }));
export const minutes = (list) => Math.max(2, Math.round(list.reduce((s, m) => s + m.sets * (m.target * MOVE[m.id].pace + (m.calm ? 14 : 28)), 0) / 60));
const WARM = ["armcircle", "crosscrunch", "sidebend", "punch"], COOL = ["fold", "child", "cobra", "dog", "catcow"];
const lvl = (me) => Math.min(3, Math.max(1, me.level || 1)) - 1;

// The nearest move that does the same job and spares the sore places.
export function stand_in(id, ok, taken = []) {
  const m = MOVE[id], can = Object.keys(MOVE).filter((x) => x !== id && (!OWN.has(MOVE[x].part) || (MOVE[x].part === m.part && m.part !== "stretch")) && ok(x) && !taken.includes(x));
  return can.find((x) => MOVE[x].part === m.part && !!MOVE[x].jump <= !!m.jump) || can.find((x) => MOVE[x].part === m.part) || can.find((x) => !MOVE[x].jump) || null;
}
const EASIER = { pushup: "kneepush", jumpsquat: "squat", jack: "crosscrunch", bicycle: "crunch", lunge: "squat", legraise: "crunch", climber: "plank" };
export const easier = (id) => EASIER[id] || null;

export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const back = (key, n) => { const [y, m, d] = key.split("-").map(Number); return day(new Date(y, m - 1, d - n)); };
export const between = (a, b) => Math.round((Date.parse(b + "T12:00Z") - Date.parse(a + "T12:00Z")) / 864e5);
const weekday = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d).getDay(); };

// Everything that should be left alone today: what the person told us about, and anything that hurt in the last three days.
// A pain they have marked as gone stops counting. One they say is still there starts its three days again.
// One that is only being watched counts for today alone: tomorrow the coach asks first.
export function resting(me, log, today, pains = []) {
  const gone = new Set(pains.filter((p) => p.gone && !pains.some((q) => q.place === p.place && !q.gone)).map((p) => p.place));
  return new Set([...(me.sore || []), ...log.filter((x) => x.day <= today && between(x.day, today) <= 3).flatMap((x) => x.pain || []).filter((x) => !gone.has(x)), ...pains.filter((p) => !p.gone && between(p.last, today) <= (p.watch ? 0 : 3)).map((p) => p.place)]);
}

// me: { goal, level, days: [0-6], sore: [joints], mins, quiet, program: { id, from } }   log: [{ day, moves: [{ id, done, target }], pain: [joints], finished }]
// now: { mood: "great" | "okay" | "tired", pains: [{ place, last, gone }], swaps: { from: to } }
export function plan(me, log, today, now = {}) {
  const past = log.filter((x) => x.day < today && !x.extra).sort((a, b) => (a.day < b.day ? -1 : 1));
  const last = past.at(-1), gap = last ? between(last.day, today) : 0, L = lvl(me), mins = me.mins || 10, tired = now.mood === "tired";
  const rest = resting(me, log, today, now.pains), ok = (id) => !MOVE[id].joints.some((j) => rest.has(j)) && !(me.quiet && MOVE[id].jump);
  const prog = me.program && PROGRAMS[me.program.id], mine = prog ? past.filter((x) => x.day >= me.program.from).length : past.length;
  const list = prog?.days || DAYS[me.goal] || DAYS.move, wish = list[mine % list.length], many = Math.max(2, (mins <= 5 ? 2 : mins <= 10 ? 4 : 5) - (tired && mins > 5 ? 1 : 0));
  const picked = [];
  for (let id of wish) {
    if (picked.length >= many) break;
    if (L === 0 && !prog && (id === "pushup" || id === "jumpsquat")) id = EASIER[id]; // beginners start with the gentler one
    if (now.swaps?.[id] && MOVE[now.swaps[id]]) id = now.swaps[id];
    const use = ok(id) && !picked.includes(id) ? id : stand_in(id, ok, [...picked, ...wish]);
    if (use && !picked.includes(use)) picked.push(use);
  }
  const back2 = gap >= 4;
  const moves = picked.map((id) => {
    const m = past.flatMap((x) => x.moves.filter((m) => m.id === id)).at(-1), step = stepFor(id), base = MOVE[id].base, low = Math.ceil(base[0] * .6);
    let target = base[L], why = "Your starting point";
    if (m) {
      if (m.done >= m.target) { target = m.target + step; why = `You finished ${m.target}, so ${step} more`; }
      else { target = Math.max(low, Math.round((m.done + m.target) / 2)); why = target < m.target ? `You did ${m.done} of ${m.target}, so a little less` : "Same again"; }
      if (back2) { target = Math.max(low, Math.round(target * .7)); why = `Lighter after ${gap} days off`; }
    }
    if (tired) { target = Math.max(low, Math.round(target * .75)); why = "Lighter, because you're tired today"; }
    if (now.mood === "great" && m && m.done >= m.target) { target += step; why = "You feel great, so a bit extra"; }
    target = Math.min(target, base[2] * 3);
    return { id, target, sets: Math.max(1, (L > 0 ? 3 : 2) + (mins >= 20 ? 1 : 0) - (tired ? 1 : 0)), why };
  });
  const ends = (from, n, seed) => { const can = from.filter((id) => ok(id) && !picked.includes(id)); return can.length ? Array.from({ length: Math.min(n, can.length) }, (_, i) => can[(seed + i) % can.length]).map((id) => ({ id, target: MOVE[id].base[Math.min(1, L)], sets: 1, why: "" })) : []; };
  const warm = ends(WARM, mins <= 5 ? 1 : 2, past.length).map((m) => ({ ...m, kind: "warm" })), cool = ends(COOL, mins <= 5 ? 1 : 2, past.length).map((m) => ({ ...m, kind: "cool" }));
  const of = (l, r) => l.reduce((s, m) => s + m.sets * (m.target * MOVE[m.id].pace + r), 0);
  return { day: today, moves, warm, cool, all: [...warm, ...moves, ...cool], minutes: Math.max(4, Math.round((of(moves, 30) + of(warm, 12) + of(cool, 12)) / 60)), restDay: !(me.days || [1, 3, 5]).includes(weekday(today)), comeback: back2, gap, resting: [...rest], program: prog ? { ...me.program, name: prog.name, done: mine, of: 12 } : null };
}

// Three gentle moves that leave a sore place alone.
const LOADS = { back: ["bridge", "sidebend", "crosscrunch"], hip: ["bridge", "crosscrunch"], knee: ["crosscrunch"], shoulder: ["armcircle"], elbow: ["armcircle"], neck: ["armcircle", "bridge"] };
export function gentle(place, rest = new Set()) {
  const bad = new Set([...rest, place]);
  return ["bridge", "armcircle", "sidebend", "crosscrunch", "calf", "punch", "squat"].filter((id) => ![...bad].some((j) => MOVE[id].joints.includes(j) || LOADS[j]?.includes(id))).slice(0, 3);
}

// A one-off session, with sore places swapped out.
export function session(ids, me, log, today, now = {}, L = lvl(me), sets = 1, calm = false) {
  const rest = resting(me, log, today, now.pains), ok = (id) => !MOVE[id].joints.some((j) => rest.has(j)), out = [];
  for (const id of ids) { const use = ok(id) ? id : MOVE[id].part === "stretch" || MOVE[id].part === "yoga" ? COOL.find((x) => ok(x) && !ids.includes(x) && !out.includes(x)) : stand_in(id, ok, [...ids, ...out]); if (use && !out.includes(use)) out.push(use); }
  return out.map((id) => ({ id, target: MOVE[id].base[L], sets, why: "", calm }));
}

// The next training day after today, planned from everything done so far.
export function next(me, log, today, now = {}) {
  const later = { pains: now.pains };
  for (let i = 1; i <= 7; i++) { const p = plan(me, log, back(today, -i), later); if (!p.restDay) return p; }
  return plan(me, log, back(today, -1), later);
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

// Rough energy use from the time each move takes. Standard activity values, light to hard.
const EFFORT = { legs: 5, arms: 5, back: 3.5, core: 3.8, cardio: 8, stretch: 2.3, yoga: 2.8, pilates: 3.5, kids: 6 };
export const energy = (moves, kg = 65) => moves.reduce((s, m) => s + ((m.total ?? m.done) * MOVE[m.id].pace / 60) * EFFORT[MOVE[m.id].part] * 3.5 * kg / 200, 0);
export const burned = (moves, kg) => Math.round(energy(moves, kg));
export const spent = (moves) => moves.reduce((s, m) => s + (m.total ?? m.done) * MOVE[m.id].pace, 0) / 60;

const all = (log) => log.flatMap((x) => x.moves || []);
export const BADGES = [
  ["first", "Showed up", "Finish one workout", (l) => l.some((x) => x.finished)], ["week", "Whole week", "Keep every planned day for a week", (l, me, t) => streak(me, l, t) >= Math.max(3, (me.days || []).length)],
  ["hundred", "Hundred club", "100 reps", (l) => totals(l).reps >= 100], ["thousand", "Four digits", "1,000 reps", (l) => totals(l).reps >= 1000],
  ["minute", "Human table", "Hold a plank for 60 seconds", (l) => (totals(l).best.plank || 0) >= 60], ["real", "The real thing", "One full push-up", (l) => (totals(l).best.pushup || 0) >= 1],
  ["excuse", "Excuse slayer", "Beat 5 excuses", (l, me, t, ex) => ex.filter((x) => x.won).length >= 5], ["back", "Came back", "Return after 4 days off", (l) => { const d = [...new Set(l.map((x) => x.day))].sort(); return d.some((x, i) => i && between(d[i - 1], x) >= 4); }],
  ["clean", "Clean set", "A full set with no corrections", (l) => all(l).some((m) => m.form >= 100)], ["tour", "Tried it all", "15 different moves", (l) => Object.keys(totals(l).by).length >= 15],
];
export const badges = (me, log, today, ex = []) => BADGES.map(([id, name, how, ok]) => ({ id, name, how, got: !!ok(log, me, today, ex) }));

// Every day of the last n weeks, Monday first, for the calendar.
export function calendar(log, today, weeks = 5) {
  const start = back(back(today, (weekday(today) + 6) % 7), 7 * (weeks - 1)), by = {};
  for (const x of log) for (const m of x.moves || []) by[x.day] = (by[x.day] || 0) + (m.done > 0 ? 1 : 0);
  return Array.from({ length: weeks * 7 }, (_, i) => { const k = back(start, -i); return { day: k, n: by[k] || 0, future: k > today, today: k === today }; });
}
