// Counts reps from body points. No drawing, no camera, no network: just positions in, counts and form tips out.
// Points follow MediaPipe's numbering. x and y are 0 to 1, y grows downwards. `shape` is width / height of the picture.

export const P = { nose: 0, earL: 7, earR: 8, shoL: 11, shoR: 12, elbL: 13, elbR: 14, wriL: 15, wriR: 16, hipL: 23, hipR: 24, kneL: 25, kneR: 26, ankL: 27, ankR: 28, heeL: 29, heeR: 30, toeL: 31, toeR: 32 };

const SURE = 0.5;
const deg = 180 / Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (x, from, to) => clamp((x - from) / (to - from));

export function angle(a, b, c) {
  const u = Math.atan2(a.y - b.y, a.x - b.x), v = Math.atan2(c.y - b.y, c.x - b.x);
  const d = Math.abs(u - v) * deg;
  return d > 180 ? 360 - d : d;
}

function read(points, shape) {
  const g = {};
  for (const [n, i] of Object.entries(P)) { const p = points[i]; g[n] = { x: p.x * shape, y: p.y, v: p.visibility ?? 1 }; }
  const side = (s) => (g["hip" + s].v + g["kne" + s].v + g["ank" + s].v + g["sho" + s].v + g["elb" + s].v) / 5;
  g.near = side("L") >= side("R") ? "L" : "R";
  const n = g.near;
  g.sho = g["sho" + n]; g.elb = g["elb" + n]; g.wri = g["wri" + n]; g.hip = g["hip" + n]; g.kne = g["kne" + n]; g.ank = g["ank" + n];
  g.mid = (a, b) => ({ x: (g[a].x + g[b].x) / 2, y: (g[a].y + g[b].y) / 2 });
  const s = g.mid("shoL", "shoR"), h = g.mid("hipL", "hipR");
  g.torso = Math.hypot(s.x - h.x, s.y - h.y) || 0.001;
  g.tilt = Math.atan2(Math.abs(s.x - h.x), Math.abs(s.y - h.y)) * deg; // 0 upright, 90 lying
  return g;
}
const seen = (g, ...names) => names.every((n) => g[n].v >= SURE);

// The thigh's drop works from the front, where the knee angle hides; the knee angle works from the side.
function sit(g, s) {
  const h = g["hip" + s], k = g["kne" + s], a = g["ank" + s];
  const thigh = (k.y - h.y) / g.torso;            // about .8 standing, near 0 when level
  const bend = angle(h, k, a);                    // about 175 standing, about 90 at the bottom
  return Math.max(span(thigh, 0.62, 0.16), span(bend, 160, 98));
}

const lineOf = (g) => angle(g.sho, g.hip, g.ank.v > SURE ? g.ank : g.kne); // 180 when shoulders, hips and feet make one line
const sag = (g) => { const k = lineOf(g); return k < 152 ? (g.hip.y > (g.sho.y + (g.ank.v > SURE ? g.ank : g.kne).y) / 2 ? "hips-low" : "hips-high") : null; };
const wide = (g) => Math.abs(g.shoL.x - g.shoR.x) / g.torso; // large when the person faces the camera
const heels = (g) => (seen(g, "toeL", "toeR", "heeL", "heeR") ? Math.min(g.toeL.y - g.heeL.y, g.toeR.y - g.heeR.y) / g.torso : 0);
const up = (g, a, b) => (g[b].y - g[a].y) / g.torso; // how far a is above b, in body lengths

const leg = (g, s) => angle(g["hip" + s], g["kne" + s], g["ank" + s]);
const broad = (g) => Math.abs(g.ankL.x - g.ankR.x) / g.torso; // how far apart the feet are
const level = (g) => Math.abs(up(g, "wriL", "shoL")) < 0.42 && Math.abs(up(g, "wriR", "shoR")) < 0.42 && Math.abs(g.wriL.x - g.wriR.x) > g.torso * 1.5;

/* Each move: needs (points that must be visible), depth(g) from 0 start to 1 far end, tip(g, depth) one thing to fix. */
export const MOVES = {
  squat: {
    lying: false, needs: ["hip", "kne", "ank", "sho"],
    depth: (g) => (sit(g, "L") + sit(g, "R")) / 2,
    tip: (g, d) => {
      const knees = Math.abs(g.kneL.x - g.kneR.x), feet = Math.abs(g.ankL.x - g.ankR.x);
      if (d > 0.6 && wide(g) > 0.5 && feet > g.torso * 0.3 && knees < feet * 0.88) return "knees"; // measured: good squats stay above .98, caved ones sit at .77 to .88
      if (d > 0.6 && heels(g) > 0.28) return "heels"; // flat feet measure .04 to .18, raised heels .35 and up
      if (d > 0.6 && g.tilt > 58) return "chest";
      return null;
    },
  },
  lunge: {
    lying: false, needs: ["hip", "kne", "ank"],
    depth: (g) => {
      const L = angle(g.hipL, g.kneL, g.ankL), R = angle(g.hipR, g.kneR, g.ankR);
      const drop = (Math.max(g.ankL.y, g.ankR.y) - (g.hipL.y + g.hipR.y) / 2) / g.torso; // hips sink towards the floor
      return clamp(0.5 * span((L + R) / 2, 160, 105) + 0.5 * span(drop, 1.45, 0.95));
    },
    tip: (g, d) => (d > 0.6 && g.tilt > 28 ? "chest" : null),
  },
  sumo: {
    lying: false, needs: ["hipL", "hipR", "kneL", "kneR", "ankL", "ankR"],
    depth: (g) => (sit(g, "L") + sit(g, "R")) / 2,
    tip: (g, d) => {
      const knees = Math.abs(g.kneL.x - g.kneR.x), feet = Math.abs(g.ankL.x - g.ankR.x);
      if (d > 0.6 && wide(g) > 0.4 && knees < feet * 0.75) return "knees";
      return d > 0.6 && g.tilt > 40 ? "chest" : null;
    },
  },
  jumpsquat: {
    quick: 260, lying: false, needs: ["hip", "kne", "ank", "sho"],
    depth: (g) => (sit(g, "L") + sit(g, "R")) / 2,
    tip: (g, d) => (d > 0.6 && g.tilt > 58 ? "chest" : null),
  },
  sidelunge: {
    smooth: 130, lying: false, needs: ["hipL", "hipR", "kneL", "kneR", "ankL", "ankR"], each: ["L", "R"],
    depth: (g, s) => { // the hips travel over one foot and sink
      const feet = Math.abs(g.ankL.x - g.ankR.x), over = ((g.hipL.x + g.hipR.x) / 2 - (g.ankL.x + g.ankR.x) / 2) * Math.sign(g.ankL.x - g.ankR.x || 1) * (s === "L" ? 1 : -1);
      return feet < g.torso * 0.7 ? 0 : span(over / feet, 0.04, 0.13) * span((Math.max(g.ankL.y, g.ankR.y) - (g.hipL.y + g.hipR.y) / 2) / g.torso, 1.5, 1.27);
    },
    tip: () => null,
  },
  calf: {
    smooth: 90, quick: 250, lying: false, needs: ["hipL", "hipR", "shoL", "shoR", "ankL", "ankR"], base: true, // measured against how tall the person stood at the start
    depth: (g, s, c) => { const h = (g.shoL.y + g.shoR.y) / 2, t = (c.tall = c.tall ?? h); c.tall += (h - t) * (h > t ? 0.2 : 0.002); return span((c.tall - h) / g.torso, 0.03, 0.16); },
    tip: () => null,
  },
  crosscrunch: {
    lying: false, needs: ["hipL", "hipR", "kneL", "kneR"], each: ["L", "R"],
    depth: (g, s) => span((g["kne" + s].y - g["hip" + s].y) / g.torso, 0.55, 0.12),
    tip: () => null,
  },
  buttkick: {
    quick: 80, lying: false, needs: ["kneL", "kneR", "ankL", "ankR", "hipL", "hipR"], each: ["L", "R"],
    depth: (g, s) => span((g["ank" + s].y - g["kne" + s].y) / g.torso, 0.66, 0.2) * ((g["kne" + s].y - g["hip" + s].y) / g.torso > 0.35 ? 1 : 0.3),
    tip: () => null,
  },
  punch: {
    quick: 60, lying: false, needs: ["shoL", "shoR", "elbL", "elbR", "wriL", "wriR"], each: ["L", "R"],
    depth: (g, s) => span(angle(g["sho" + s], g["elb" + s], g["wri" + s]), 72, 138) * (up(g, "wri" + s, "sho" + s) > -0.45 ? 1 : 0), // a hanging arm is straight too
    tip: (g) => (g.wriL.y > g.shoL.y + g.torso * 0.55 && g.wriR.y > g.shoR.y + g.torso * 0.55 ? "guard" : null),
  },
  armcircle: {
    quick: 250, lying: false, needs: ["shoL", "shoR", "wriL", "wriR", "hipL", "hipR"],
    depth: (g) => span((up(g, "wriL", "shoL") + up(g, "wriR", "shoR")) / 2, -0.6, 0.65),
    tip: () => null,
  },
  sidebend: {
    lying: false, needs: ["shoL", "shoR", "hipL", "hipR"], each: ["L", "R"], keepUp: true,
    depth: (g, s) => { const t = (g.shoL.x + g.shoR.x - g.hipL.x - g.hipR.x) / 2 / g.torso * Math.sign(g.shoL.x - g.shoR.x || 1); return span(s === "L" ? t : -t, 0.05, 0.3); },
    tip: () => null,
  },
  kneepush: {
    lying: true, needs: ["sho", "elb", "wri", "hip"],
    depth: (g) => span(angle(g.sho, g.elb, g.wri), 152, 92),
    tip: (g) => { const k = angle(g.sho, g.hip, g.kne); return k < 145 ? (g.hip.y > (g.sho.y + g.kne.y) / 2 ? "hips-low" : "hips-high") : null; },
  },
  climber: {
    quick: 80, lying: true, needs: ["shoL", "hipL", "kneL", "kneR"], each: ["L", "R"],
    depth: (g, s) => span(angle(g["sho" + s], g["hip" + s], g["kne" + s]), 140, 85),
    tip: () => null,
  },
  crunch: {
    smooth: 80, lying: true, needs: ["sho", "hip", "kne"], base: true,
    depth: (g, s, c) => { const lift = Math.atan2(g.hip.y - g.sho.y, Math.abs(g.hip.x - g.sho.x)) * deg; c.flat = Math.min(c.flat ?? lift, lift); return span(lift - c.flat, 5, 24); },
    tip: () => null,
  },
  legraise: {
    smooth: 80, lying: true, needs: ["sho", "hip", "kne", "ank"],
    depth: (g) => span(angle(g.sho, g.hip, g.ank), 160, 108),
    tip: (g, d) => (d > 0.4 && angle(g.hip, g.kne, g.ank) < 125 ? "legs" : null),
  },
  bicycle: {
    quick: 100, lying: true, needs: ["shoL", "hipL", "kneL", "kneR", "hipR"], each: ["L", "R"],
    depth: (g, s) => span(angle(g["hip" + s], g["kne" + s], g["ank" + s]), 150, 95),
    tip: () => null,
  },
  superman: {
    smooth: 90, lying: true, needs: ["sho", "hip", "wri", "ank"],
    depth: (g) => { const a = g.hip.y - (g.wri.y + g.sho.y) / 2, b = g.hip.y - g.ank.y; return span((a + b * 0.7) / g.torso, 0.05, 0.42); },
    tip: () => null,
  },
  birddog: {
    lying: true, needs: ["shoL", "shoR", "hipL", "hipR"], each: ["L", "R"], // s is the leg
    depth: (g, s) => { const h = g["hip" + s], a = g["ank" + s], k = g["kne" + s]; return span((k.y - h.y) / g.torso, 0.62, 0.15) * (angle(h, k, a) > 130 ? 1 : 0.6); },
    tip: () => null,
  },
  catcow: {
    smooth: 110, quick: 600, lying: true, needs: ["nose", "sho", "hip"],
    depth: (g) => span((g.nose.y - g.sho.y) / g.torso, -0.12, 0.42),
    tip: () => null,
  },
  rollup: {
    smooth: 110, quick: 700, lying: true, any: true, needs: ["sho", "hip", "kne"],
    depth: (g) => span(up(g, "sho", "hip"), 0.2, 0.6) * (Math.abs(g.kne.y - g.hip.y) < g.torso * 0.6 ? 1 : 0), // legs stay down, shoulders come up
    tip: () => null,
  },
  swim: {
    smooth: 70, quick: 120, lying: true, needs: ["shoL", "shoR", "wriL", "wriR", "hip"], each: ["L", "R"],
    depth: (g, s) => span((g["wri" + (s === "L" ? "R" : "L")].y - g["wri" + s].y) / g.torso, 0.03, 0.22),
    tip: () => null,
  },
  star: { quick: 260, lying: false, needs: ["hip", "kne", "ank", "sho"], depth: (g) => clamp((sit(g, "L") + sit(g, "R")) / 1.4), tip: () => null }, // easier to please: this one is for children
  frog: { quick: 260, lying: false, needs: ["hip", "kne", "ank", "sho"], depth: (g) => clamp((sit(g, "L") + sit(g, "R")) / 1.4), tip: () => null }, // easier to please: this one is for children
  // Held positions: the clock only runs while the shape is right.
  warrior: {
    lying: false, hold: true, needs: ["shoL", "shoR", "wriL", "wriR", "hipL", "hipR", "kneL", "kneR", "ankL", "ankR"],
    ok: (g) => broad(g) > 1.3 && level(g) && Math.min(leg(g, "L"), leg(g, "R")) < 148 && Math.max(leg(g, "L"), leg(g, "R")) > 146,
    tip: (g) => (broad(g) < 1.3 ? null : !level(g) ? "arms" : Math.min(leg(g, "L"), leg(g, "R")) > 150 ? "low" : null),
  },
  tree: { lying: false, hold: true, needs: ["hipL", "hipR", "kneL", "kneR", "ankL", "ankR"], ok: (g) => Math.abs(g.ankL.y - g.ankR.y) > g.torso * 0.35 && Math.max(leg(g, "L"), leg(g, "R")) > 155, tip: () => null },
  chair: {
    lying: false, hold: true, needs: ["sho", "wri", "hip", "kne", "ank"],
    ok: (g) => (sit(g, "L") + sit(g, "R")) / 2 > 0.4 && up(g, "wri", "sho") > 0.25,
    tip: (g) => { const d = (sit(g, "L") + sit(g, "R")) / 2, high = up(g, "wri", "sho") > 0.25; return high && d > 0.12 && d < 0.4 ? "low" : !high && d > 0.4 ? "arms" : null; },
  },
  triangle: {
    lying: false, hold: true, any: true, needs: ["shoL", "shoR", "wriL", "wriR", "hipL", "hipR", "ankL", "ankR"],
    ok: (g) => broad(g) > 0.7 && g.tilt > 38 && Math.max(up(g, "wriL", "shoL"), up(g, "wriR", "shoR")) > 0.4 && Math.max(leg(g, "L"), leg(g, "R")) > 150,
    tip: (g) => (broad(g) > 1.1 && g.tilt > 38 && Math.min(leg(g, "L"), leg(g, "R")) < 135 ? "legs" : null),
  },
  hundred: {
    lying: true, any: true, hold: true, needs: ["sho", "hip", "kne", "ank"],
    ok: (g) => up(g, "ank", "hip") > 0.3 && up(g, "sho", "hip") < 0.75 && angle(g.sho, g.hip, g.ank) < 168 && angle(g.sho, g.hip, g.ank) > 88,
    tip: () => null,
  },
  teaser: {
    lying: true, any: true, hold: true, needs: ["sho", "hip", "kne", "ank"],
    ok: (g) => up(g, "ank", "hip") > 0.3 && up(g, "sho", "hip") > 0.4 && angle(g.sho, g.hip, g.ank) < 125,
    tip: (g) => (up(g, "ank", "hip") > 0.3 && up(g, "sho", "hip") > 0.4 && leg(g, g.near) < 128 ? "legs" : null),
  },
  cobra: { lying: true, any: true, hold: true, needs: ["sho", "hip", "kne"], ok: (g) => up(g, "sho", "hip") > 0.32 && Math.abs(g.kne.y - g.hip.y) < g.torso * 0.4, tip: () => null },
  child: { lying: true, any: true, hold: true, needs: ["sho", "hip", "kne"], ok: (g) => up(g, "sho", "hip") < 0.3 && angle(g.sho, g.hip, g.kne) < 85, tip: () => null },
  dog: { lying: true, any: true, hold: true, needs: ["sho", "hip", "ank"], ok: (g) => up(g, "hip", "sho") > 0.3 && angle(g.sho, g.hip, g.ank) < 125, tip: (g) => (angle(g.hip, g.kne, g.ank) < 135 ? "legs" : null) },
  fold: { lying: false, any: true, hold: true, needs: ["sho", "hip", "ank"], ok: (g) => up(g, "sho", "hip") < 0.35 && up(g, "hip", "ank") > 0.9, tip: () => null },
  pushup: {
    lying: true, needs: ["sho", "elb", "wri", "hip"],
    depth: (g) => span(angle(g.sho, g.elb, g.wri), 152, 92),
    tip: (g) => { return sag(g); },
  },
  bridge: {
    smooth: 95, lying: true, needs: ["sho", "hip", "kne"],
    depth: (g) => {
      const t = (g.hip.x - g.sho.x) / ((g.kne.x - g.sho.x) || 1e-6), line = g.sho.y + (g.kne.y - g.sho.y) * t;
      return g.hip.y < line ? 1 : span(angle(g.sho, g.hip, g.kne), 138, 164); // hips level with the line or above it
    },
    tip: () => null,
  },
  jack: {
    quick: 200, lying: false, needs: ["shoL", "shoR", "wriL", "wriR", "hipL", "hipR"],
    depth: (g) => {
      const arms = ((g.shoL.y - g.wriL.y) + (g.shoR.y - g.wriR.y)) / 2 / g.torso; // below the shoulder is negative
      return span(arms, -0.5, 0.55);
    },
    tip: (g, d) => (d > 0.8 && g.ankL.v > SURE && g.ankR.v > SURE && Math.abs(g.ankL.x - g.ankR.x) < Math.abs(g.shoL.x - g.shoR.x) * 0.95 ? "feet" : null),
  },
  knees: {
    quick: 80, lying: false, needs: ["hipL", "hipR", "kneL", "kneR"], each: ["L", "R"],
    depth: (g, s) => span((g["kne" + s].y - g["hip" + s].y) / g.torso, 0.55, 0.12),
    tip: () => null,
  },
  plank: {
    lying: true, hold: true, needs: ["sho", "hip"],
    ok: (g) => g.tilt > 55 && angle(g.sho, g.hip, g.ank.v > SURE ? g.ank : g.kne) > 150,
    tip: sag,
  },
};

const DOWN = 0.68, UP = 0.28, QUICK = 420; // go past DOWN, come back past UP, not faster than QUICK ms

export class Counter {
  constructor(move) {
    this.move = MOVES[move];
    this.count = 0; this.depth = 0; this.held = 0; this.tip = null;
    this.sides = {}; this.last = null; this.tips = {};
  }
  // Returns what changed: { visible, counted, depth, tip, almost }
  see(points, shape, now) {
    const out = { visible: false, counted: false, depth: this.depth, tip: null, almost: false };
    const dt = this.last === null ? 0 : Math.min(500, now - this.last);
    this.last = now;
    if (!points) return out;
    const m = this.move, g = read(points, shape);
    if (!seen(g, ...m.needs)) return out;
    out.visible = true;
    if (!m.any && m.lying !== g.tilt > (m.lying ? 38 : 66)) { out.wrongWay = true; return out; }
    if (m.hold) {
      const good = m.ok(g);
      this.steady = good ? Math.min(700, (this.steady || 0) + dt) : Math.max(0, (this.steady || 0) - dt * 3); // one bad reading doesn't restart the clock
      if (good && this.steady > 350) { const before = Math.floor(this.held / 1000); this.held += dt; this.count = Math.floor(this.held / 1000); out.counted = this.count > before; }
      out.depth = this.depth = good ? 1 : 0;
      out.tip = this.#steadyTip(m.tip(g), dt);
      return out;
    }
    for (const s of m.each || ["both"]) {
      const t = (this.sides[s] ??= { d: 0, stage: "up", since: now, top: 0 });
      const raw = m.depth(g, s, (this.self ??= {}));
      t.d += (raw - t.d) * (1 - Math.exp(-dt / (m.smooth ?? 55) || 0)); // smooths camera jitter
      if (!dt) t.d = raw;
      if (t.stage === "up") {
        t.top = Math.max(t.top, t.d);
        if (t.d > DOWN) { t.stage = "down"; t.since = now; }
        else if (t.d < 0.15) { if (t.top > 0.4) out.almost = true; t.top = 0; }
      } else if (t.d < UP && now - t.since > (m.quick ?? QUICK)) {
        t.stage = "up"; t.top = 0; this.count++; out.counted = true; out.side = s;
      }
      this.depth = m.each ? Math.max(...Object.values(this.sides).map((x) => x.d)) : t.d;
    }
    out.depth = this.depth;
    if (m.each) out.at = Math.max(...Object.entries(this.sides).map(([, x]) => x.d)) === this.sides.L?.d ? "L" : "R";
    out.tip = this.#steadyTip(m.tip(g, this.depth), dt);
    return out;
  }
  // Only speak up about form when the same thing has been wrong for a moment.
  #steadyTip(tip, dt) {
    if (tip !== this.tip) { this.tip = tip; this.tipFor = 0; return null; }
    if (!tip) return null;
    const was = this.tipFor;
    this.tipFor += dt;
    if (was < 420 && this.tipFor >= 420) { this.tips[tip] = (this.tips[tip] || 0) + 1; return tip; }
    return null;
  }
}

// Is the whole body in the picture, and roughly the right size?
export function framing(points, lying) {
  if (!points) return "none";
  const need = lying ? [P.shoL, P.hipL, P.kneL, P.shoR, P.hipR, P.kneR] : [P.shoL, P.shoR, P.hipL, P.hipR, P.kneL, P.kneR, P.ankL, P.ankR];
  const pairs = lying ? [[P.shoL, P.shoR], [P.hipL, P.hipR], [P.kneL, P.kneR]] : need.map((i) => [i]);
  const inside = (p) => p.x > 0.01 && p.x < 0.99 && p.y > 0.01 && p.y < 0.995 && (p.visibility ?? 1) > 0.45;
  if (!pairs.every((q) => q.some((i) => inside(points[i])))) return "part";
  if (!lying) { const h = Math.max(points[P.ankL].y, points[P.ankR].y) - points[P.nose].y; if (h < 0.3) return "far"; }
  return "good";
}

// Which joints to light up for each correction, so the person sees what to move and not only hears it.
export const SHOW = {
  arms: { at: ["wriL", "wriR"], way: "up" }, knees: { at: ["kneL", "kneR"], way: "out" }, chest: { at: ["shoL", "shoR"], way: "up" }, "hips-low": { at: ["hipL", "hipR"], way: "up" }, "hips-high": { at: ["hipL", "hipR"], way: "down" },
  feet: { at: ["ankL", "ankR"], way: "out" }, low: { at: ["hipL", "hipR"], way: "down" }, legs: { at: ["kneL", "kneR"], way: "up" }, guard: { at: ["wriL", "wriR"], way: "up" }, heels: { at: ["ankL", "ankR"], way: "down" },
};
