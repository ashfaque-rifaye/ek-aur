// Draws a coach on a canvas. Every rep leaves a coloured layer behind them: the picture is the count.
export const LAYERS = ["#F2382C", "#12A594", "#FF6FA3", "#2B7BE4", "#FFB21A", "#8E5BD6"];
import { FILMS as BOTH, KID_FILMS } from "./films.js";
const FILMS = { ...KID_FILMS, ...BOTH };
export const LYING = new Set(["pushup", "kneepush", "bridge", "plank", "superman", "birddog", "crunch", "legraise", "bicycle", "climber", "catcow", "cobra", "dog", "child", "hundred", "teaser", "rollup", "swim"]);
// ROUND moves are filmed once round: left, then right. The others are filmed from the start to the far end and played there and back.
const ROUND = new Set(["lunge", "sidelunge", "jack", "knees", "buttkick", "jumpsquat", "punch", "crosscrunch", "armcircle", "sidebend", "birddog", "climber", "bicycle", "swim", "star", "frog"]);
export const HELD = new Set(["plank", "cobra", "dog", "child", "fold", "warrior", "tree", "chair", "triangle", "hundred", "teaser"]);
const SECS = { lunge: 6.4, sidelunge: 6.4, jack: 1.4, knees: 1.1, buttkick: 1, jumpsquat: 2.4, punch: 1.5, crosscrunch: 4.4, armcircle: 2.8, sidebend: 6, birddog: 6.4, climber: 1.4, bicycle: 2.4, squat: 3, calf: 2.2, catcow: 4.6, rollup: 5, swim: 2.4, star: 2.4, frog: 2.4 };
export const count = (move) => FILMS[move] || 1;
const TAU = Math.PI * 2, unease = (d) => 0.5 - Math.sin(Math.asin(1 - 2 * d) / 3);
// Where in the round film a person is, from how deep they are and which side is working. It undoes the timing the movement was written with.
export function spot(move, d, side = "L") {
  d = Math.min(1, Math.max(0, d)); const second = side === "R" ? 0.5 : 0;
  if (move === "jack" || move === "armcircle") return Math.acos(1 - 2 * d) / TAU;
  if (move === "bicycle") return side === "R" ? Math.acos(1 - 2 * d) / TAU : Math.acos(2 * d - 1) / TAU;
  if (move === "jumpsquat" || move === "star" || move === "frog") return unease(d) * 0.42;
  if (move === "knees" || move === "buttkick" || move === "climber" || move === "punch" || move === "swim") return second + Math.asin(d) / TAU;
  return second + unease(d) * 0.21;
}
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const cache = new Map();
export function art(who, name) {
  const url = `/static/${FILMS[name.replace(/-\d+$/, "")] && /\d$/.test(name) ? "film" : "art"}/${who}/${name}.webp`;
  if (!cache.has(url)) {
    const im = new Image(); im.decoding = "async"; im.src = url;
    cache.set(url, im);
  }
  return cache.get(url);
}
export const warm = (who, move) => Promise.allSettled(Array.from({ length: count(move) }, (_, i) => art(who, `${move}-${i}`).decode()));

const tints = new Map();
function tint(im, colour) {
  const k = im.src + colour;
  if (!tints.has(k)) {
    const c = document.createElement("canvas"); c.width = im.naturalWidth >> 1; c.height = im.naturalHeight >> 1; // flat colour needs no detail
    const x = c.getContext("2d"); x.drawImage(im, 0, 0, c.width, c.height); x.globalCompositeOperation = "source-in"; x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height);
    if (tints.size > 140) tints.delete(tints.keys().next().value);
    tints.set(k, c);
  }
  return tints.get(k);
}
const ready = (im) => im && im.complete && im.naturalWidth > 0;

export class Figure {
  // layers: how many coloured copies stand behind. spread: how far apart, as a share of the figure's width.
  constructor(canvas, { who = "arjun", layers = 3, spread = 0.055, colours = LAYERS, fit = 1, anchor = "bottom" } = {}) {
    Object.assign(this, { canvas, who, layers, spread, colours, fit, anchor });
    this.x = canvas.getContext("2d"); this.name = "face-calm"; this.shown = 0; this.trail = []; this.level = 0; this.mood = "calm"; this.kick = 0;
    this.watch = new ResizeObserver(() => { this.size(); this.draw(); }); this.watch.observe(canvas); this.size();
  }
  size() {
    const r = this.canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    this.w = this.canvas.width = Math.max(1, Math.round(r.width * d)); this.h = this.canvas.height = Math.max(1, Math.round(r.height * d));
  }
  // A picture that stays: "face-calm", "pose-wave"
  still(name) { this.play = null; this.show(name); }
  show(name) {
    if (name === this.name && this.held) return;
    const im = art(this.who, name);
    const put = () => { if (this.want !== name) return; if (this.held) this.trail.unshift(this.name); this.trail.length = Math.min(this.trail.length, 8); this.name = name; this.held = im; this.draw(); };
    this.want = name;
    if (ready(im)) put(); else im.addEventListener("load", put, { once: true });
  }
  // A stage of a move, from 0 (start) to 1 (far end)
  at(move, depth, side) { const n = count(move); this.show(`${move}-${ROUND.has(move) ? Math.floor(spot(move, depth, side) * n) % n : Math.round(Math.min(1, Math.max(0, depth)) * (n - 1))}`); }
  // The most telling moment of a move, for small pictures
  best(move) { this.still(`${move}-${ROUND.has(move) ? Math.floor(spot(move, move === "armcircle" ? 0.6 : 1) * count(move)) % count(move) : count(move) - 1}`); }
  // Loops a move by itself
  loop(move, seconds = SECS[move] || 3, once = false) {
    this.play = { move, seconds, once, from: performance.now() }; warm(this.who, move); this.at(move, 0);
    if (!this.running) { this.running = true; requestAnimationFrame(this.#tick); }
  }
  // Mouth follows the voice, level 0 to 1
  talk(level) {
    this.level += (level - this.level) * 0.5;
    const l = this.level; this.show(l > 0.34 ? "face-talk2" : l > 0.1 ? "face-talk1" : `face-${this.mood}`);
  }
  bump() { this.kick = 1; if (!this.running) { this.running = true; requestAnimationFrame(this.#tick); } }
  #tick = (now) => {
    if (!this.canvas.isConnected) { this.stop(); return; }
    if (this.play) {
      const { move, seconds, once } = this.play, gone = Math.max(0, now - this.play.from) / 1000, n = count(move);
      if (calm) this.best(move);
      else if (HELD.has(move)) { // goes into the position, breathes there, and starts again
        const t = once ? gone : gone % 7; this.at(move, 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, t / 1.5))); this.breath = t > 1.5 ? Math.sin((t - 1.5) * 1.7) * 0.006 : 0; this.draw();
      } else if (ROUND.has(move)) this.show(`${move}-${Math.floor(((gone / seconds) % 1) * n) % n}`);
      else this.at(move, Math.min(1, Math.max(0, 0.5 - 0.62 * Math.cos((gone / seconds) * TAU)))); // rests a little at both ends
    }
    if (this.kick > 0.01) { this.kick *= 0.88; this.draw(); } else this.kick = 0;
    if (this.play || this.kick) requestAnimationFrame(this.#tick); else this.running = false;
  };
  stop() { this.play = null; this.running = false; this.watch.disconnect(); }
  draw() {
    const { x, w, h } = this, im = this.held; x.clearRect(0, 0, w, h);
    if (!ready(im)) return;
    const n = this.layers, k = this.spread * (1 + this.kick * 0.8);
    // room for the layers, which step up and to the left
    const s = Math.min(w / (im.naturalWidth * (1 + n * k)), h / (im.naturalHeight * (1 + n * k * 0.45))) * this.fit * (1 + (this.play ? this.breath || 0 : 0));
    const iw = im.naturalWidth * s, ih = im.naturalHeight * s, step = iw * k;
    const left = (w - iw) / 2 + (n * step) / 2, top = this.anchor === "bottom" ? h - ih : (h - ih) / 2 + (n * step * 0.45) / 2;
    for (let i = n; i > 0; i--) {
      const old = art(this.who, this.trail[Math.min(this.trail.length - 1, i * 1 - 1)] || this.name);
      const same = ready(old) && old.naturalWidth === im.naturalWidth && old.naturalHeight === im.naturalHeight ? old : im; // layers lag a frame behind each other
      x.drawImage(tint(same, this.colours[(i - 1) % this.colours.length]), left - i * step, top - i * step * 0.45, iw, ih);
    }
    x.drawImage(im, left, top, iw, ih);
  }
}
