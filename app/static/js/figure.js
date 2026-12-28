// Draws a coach on a canvas. Every rep leaves a coloured layer behind them: the picture is the count.
export const LAYERS = ["#F2382C", "#12A594", "#FF6FA3", "#2B7BE4", "#FFB21A", "#8E5BD6"];
export const FRAMES = { squat: 7, lunge: 7, jack: 6, knees: 5, pushup: 6, bridge: 5, plank: 1 };
export const LYING = new Set(["pushup", "bridge", "plank"]);
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const cache = new Map();
export function art(who, name) {
  const url = `/static/art/${who}/${name}.webp`;
  if (!cache.has(url)) {
    const im = new Image(); im.decoding = "async"; im.src = url;
    cache.set(url, im);
  }
  return cache.get(url);
}
export const warm = (who, move) => Promise.allSettled(Array.from({ length: FRAMES[move] }, (_, i) => art(who, `${move}-${i}`).decode()));

const tints = new Map();
function tint(im, colour) {
  const k = im.src + colour;
  if (!tints.has(k)) {
    const c = document.createElement("canvas"); c.width = im.naturalWidth >> 1; c.height = im.naturalHeight >> 1; // flat colour needs no detail
    const x = c.getContext("2d"); x.drawImage(im, 0, 0, c.width, c.height); x.globalCompositeOperation = "source-in"; x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height);
    if (tints.size > 90) tints.delete(tints.keys().next().value);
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
    const put = () => { if (this.want !== name) return; this.trail.unshift(this.name); this.trail.length = Math.min(this.trail.length, 8); this.name = name; this.held = im; this.draw(); };
    this.want = name;
    if (ready(im)) put(); else im.addEventListener("load", put, { once: true });
  }
  // A stage of a move, from 0 (start) to 1 (far end)
  at(move, depth) { this.show(`${move}-${Math.round(Math.min(1, Math.max(0, depth)) * (FRAMES[move] - 1))}`); }
  // Loops a move by itself
  loop(move, seconds = 2.6) {
    this.play = { move, seconds, from: performance.now() }; warm(this.who, move); this.at(move, 0);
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
      const t = ((now - this.play.from) / 1000 / this.play.seconds) % 1;
      const d = this.play.move === "knees" || this.play.move === "jack" ? 0.5 - 0.5 * Math.cos(t * Math.PI * 4) : Math.min(1, Math.max(0, 0.5 - 0.62 * Math.cos(t * Math.PI * 2))); // rests a little at both ends
      this.at(this.play.move, calm ? 1 : d);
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
    const s = Math.min(w / (im.naturalWidth * (1 + n * k)), h / (im.naturalHeight * (1 + n * k * 0.45))) * this.fit;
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
