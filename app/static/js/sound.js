// The coach's mouth and ears. Speech comes from Sarvam through our own server.
import { store } from "./store.js";

let ctx, out, meter, bins, mic, playing = null, queue = Promise.resolve(), turn = 0;
const clips = new Map();
let words = null;
export const voice = { level: 0, busy: false, muted: false, onlevel: null, trouble: "" };

export const head = () => (store.key ? { "X-Sarvam-Key": store.key } : {});
export const lines = () => (words ??= fetch("/static/lines.json").then((r) => r.json()).catch(() => { words = null; return {}; }));
export async function text(key) { const all = await lines(), me = store.me || {}; return all[me.lang || "hi-IN"]?.[me.coach || "arjun"]?.[key] || all["en-IN"]?.arjun?.[key] || ""; }

// Browsers only allow sound after a tap, so call this from one.
export function wake() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); meter = ctx.createAnalyser(); meter.fftSize = 512; bins = new Uint8Array(meter.fftSize);
    out.connect(meter); meter.connect(ctx.destination);
  }
  if (ctx.state !== "running") ctx.resume().catch(() => {});
}
const loud = (a, b) => { a.getByteTimeDomainData(b); let s = 0; for (const v of b) s += (v - 128) ** 2; return Math.sqrt(s / b.length) / 128; };

async function clip(t, who, lang) {
  const k = `${who}|${lang}|${t}`;
  if (!clips.has(k)) clips.set(k, (async () => {
    const r = await fetch("/api/say", { method: "POST", headers: { "Content-Type": "application/json", ...head() }, body: JSON.stringify({ text: t, who, lang }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || "The coach's voice is not available.");
    return ctx.decodeAudioData(await r.arrayBuffer());
  })().catch((e) => { clips.delete(k); throw e; }));
  return clips.get(k);
}
const mine = () => [store.me?.coach || "arjun", store.me?.lang || "hi-IN"];
export const fetchAhead = async (list) => { if (ctx) for (const t of list) await clip(String(t), ...mine()).catch(() => {}); };

function follow() {
  if (!playing) { voice.level = 0; voice.onlevel?.(0); return; }
  voice.level = Math.min(1, loud(meter, bins) * 4.2); voice.onlevel?.(voice.level); requestAnimationFrame(follow);
}
export function hush() { turn++; try { playing?.stop(); } catch { /* already finished */ } playing = null; voice.busy = false; queue = Promise.resolve(); }

// Says one thing after another. `now` cuts off whatever is being said.
export function say(t, { now = false, who, lang } = {}) {
  if (!t || !ctx || voice.muted) return Promise.resolve();
  if (now) hush();
  const my = turn, [w, l] = mine();
  const got = clip(String(t), who || w, lang || l); got.catch(() => {});
  const job = queue.then(async () => {
    if (my !== turn) return;
    try {
      const buf = await got; if (my !== turn) return; voice.trouble = "";
      await new Promise((done) => { const s = ctx.createBufferSource(); s.buffer = buf; s.connect(out); s.onended = () => { if (playing === s) { playing = null; voice.busy = false; } done(); }; playing = s; voice.busy = true; s.start(); follow(); });
    } catch (e) { voice.trouble = e.message; dispatchEvent(new CustomEvent("trouble", { detail: e.message })); }
  });
  queue = job; return job;
}
export const line = async (key, o) => { const t = await text(key); await say(t, o); return t; };

// A short knock for each rep, so counting never waits for the network.
export function knock(high) {
  if (!ctx || voice.muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = "triangle"; o.frequency.setValueAtTime(high ? 880 : 520, t); o.frequency.exponentialRampToValueAtTime(high ? 1320 : 240, t + 0.09);
  g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + (high ? 0.3 : 0.14)); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.32);
}
export function count(n) { if (voice.busy) return; say(String(n)); }

// ---- listening ----
const kind = () => ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => window.MediaRecorder?.isTypeSupported(t)) || "";
export async function openMic() {
  if (mic) return mic;
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error("This browser can't use the microphone.");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const a = ctx.createAnalyser(); a.fftSize = 512; const src = ctx.createMediaStreamSource(stream); src.connect(a);
  return (mic = { stream, a, src, b: new Uint8Array(512) });
}
export function closeMic() { mic?.stream.getTracks().forEach((t) => t.stop()); mic?.src.disconnect(); mic = null; }

// Records until the person stops talking. Returns null if they said nothing. `signal.stop()` ends it early.
export async function record({ onlevel, longest = 9000, wait = 5000, signal = {}, quiet, onspeech } = {}) {
  const m = await openMic(), r = new MediaRecorder(m.stream, kind() ? { mimeType: kind(), audioBitsPerSecond: 32000 } : undefined), parts = [];
  r.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const ended = new Promise((d) => (r.onstop = d)); r.start(200);
  const from = performance.now(); let spoke = 0, last = 0, floor = 0.012;
  await new Promise((done) => {
    signal.stop = () => { signal.asked = true; done(); }; signal.cancel = () => { signal.gone = true; done(); };
    const step = () => {
      const now = performance.now(), l = loud(m.a, m.b); onlevel?.(Math.min(1, l * 6));
      if (quiet?.() && !signal.said) { setTimeout(step, 30); return; } // the coach is talking: that is not the person
      if (l < floor * 2) floor += (l - floor) * 0.03;
      if (l > Math.max(0.03, floor * 3)) { spoke += 1; last = now; if (spoke === 4) { signal.said = true; onspeech?.(); } }
      if (signal.asked || signal.gone) return;
      if (spoke > 5 && now - last > 950) return done();
      if (spoke <= 5 && now - from > wait) return done();
      if (now - from > longest) return done();
      setTimeout(step, 30);
    }; step();
  });
  if (r.state !== "inactive") r.stop();
  await ended; onlevel?.(0);
  return signal.gone || (!signal.asked && spoke <= 5) || spoke < 3 ? null : new Blob(parts, { type: r.mimeType });
}

export async function talk({ audio, text: t = "", move = "", done = 0, target = 0, excuses = 0, past = [] }) {
  const f = new FormData(), me = store.me || {};
  if (audio) f.append("audio", audio, "a"); f.append("text", t); f.append("who", me.coach || "arjun"); f.append("lang", me.lang || "hi-IN"); f.append("name", me.name || "");
  f.append("move", move); f.append("done", done); f.append("target", target); f.append("excuses", excuses); f.append("past", past.map((x) => x.replaceAll("|", " ")).join("|").slice(0, 600));
  const r = await fetch("/api/talk", { method: "POST", body: f, headers: head() });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || "The coach could not hear you.");
  return r.json();
}
