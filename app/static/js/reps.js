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

/* Each move: needs (points that must be visible), depth(g) from 0 start to 1 far end, tip(g, depth) one thing to fix. */
export const MOVES = {
  squat: {
    lying: false, needs: ["hip", "kne", "ank", "sho"],
    depth: (g) => (sit(g, "L") + sit(g, "R")) / 2,
    tip: (g, d) => {
      const knees = Math.abs(g.kneL.x - g.kneR.x), feet = Math.abs(g.ankL.x - g.ankR.x);
      if (d > 0.6 && Math.abs(g.shoL.x - g.shoR.x) > g.torso * 0.45 && knees < feet * 0.72) return "knees";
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
  pushup: {
    lying: true, needs: ["sho", "elb", "wri", "hip"],
    depth: (g) => span(angle(g.sho, g.elb, g.wri), 152, 92),
    tip: (g) => { const k = angle(g.sho, g.hip, g.ank.v > SURE ? g.ank : g.kne); return k < 152 ? (g.hip.y > (g.sho.y + g.ank.y) / 2 ? "hips-low" : "hips-high") : null; },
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
    tip: (g) => { const k = angle(g.sho, g.hip, g.ank.v > SURE ? g.ank : g.kne); return k <= 150 ? (g.hip.y > (g.sho.y + g.ank.y) / 2 ? "hips-low" : "hips-high") : null; },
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
    if (m.lying !== g.tilt > (m.lying ? 38 : 66)) { out.wrongWay = true; return out; }
    if (m.hold) {
      const good = m.ok(g);
      this.steady = good ? (this.steady || 0) + dt : 0;
      if (this.steady > 350) { const before = Math.floor(this.held / 1000); this.held += dt; this.count = Math.floor(this.held / 1000); out.counted = this.count > before; }
      out.depth = this.depth = good ? 1 : 0;
      out.tip = this.#steadyTip(m.tip(g), dt);
      return out;
    }
    for (const s of m.each || ["both"]) {
      const t = (this.sides[s] ??= { d: 0, stage: "up", since: now, top: 0 });
      const raw = m.depth(g, s);
      t.d += (raw - t.d) * (1 - Math.exp(-dt / (m.smooth ?? 55) || 0)); // smooths camera jitter
      if (!dt) t.d = raw;
      if (t.stage === "up") {
        t.top = Math.max(t.top, t.d);
        if (t.d > DOWN) { t.stage = "down"; t.since = now; }
        else if (t.d < 0.15) { if (t.top > 0.4) out.almost = true; t.top = 0; }
      } else if (t.d < UP && now - t.since > (m.quick ?? QUICK)) {
        t.stage = "up"; t.top = 0; this.count++; out.counted = true;
      }
      this.depth = m.each ? Math.max(...Object.values(this.sides).map((x) => x.d)) : t.d;
    }
    out.depth = this.depth;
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
