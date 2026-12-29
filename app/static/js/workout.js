// A whole workout: camera check, sets, excuses, rests, result.
import { heart, beating, begin, end } from "./heart.js";
import { zone, pulse, ZONES } from "./insights.js";
import { $, $$, esc, fig, hues, who, COACH, MIC, toast, plural } from "./ui.js";
import { store } from "./store.js";
import { MOVE, plan, day, session, QUICK, JOINTS, easier, gentle, energy, resting, STYLES, KIDS, PLAY, play } from "./plan.js";
import { Counter, MOVES, framing, P, SHOW } from "./reps.js";
import { warm, LYING, LAYERS } from "./figure.js";
import { facing, FIX } from "./guide.js";
import { say, line, wake, hush, voice, knock, count, record, openMic, closeMic, talk, fetchAhead, text } from "./sound.js";
import { pain } from "./screens.js";

let pose = null; // the body-tracking model is kept between workouts
async function eyes() {
  if (pose) return pose;
  const { PoseLandmarker } = await import("/static/lib/pose/vision_bundle.mjs");
  const files = { wasmLoaderPath: "/static/lib/pose/vision_wasm_internal.js", wasmBinaryPath: "/static/lib/pose/vision_wasm_internal.wasm" };
  const make = (delegate) => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: "/static/models/pose_landmarker_lite.task", delegate }, runningMode: "VIDEO", numPoses: 1 });
  return (pose = await make("GPU").catch(() => make("CPU")));
}
const BONES = [[P.shoL, P.shoR], [P.hipL, P.hipR], [P.shoL, P.hipL], [P.shoR, P.hipR], [P.shoL, P.elbL], [P.elbL, P.wriL], [P.shoR, P.elbR], [P.elbR, P.wriR], [P.hipL, P.kneL], [P.kneL, P.ankL], [P.hipR, P.kneR], [P.kneR, P.ankR]];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const LOWER = new Set(["squat", "sumo", "lunge", "sidelunge", "jumpsquat", "pushup", "kneepush"]); // where "go lower" is the right advice for half a rep
// Which part hurts, when they already said so. Otherwise the next screen asks.
const PLACE = { knee: /ghutn|ghutan|knee|घुटन|गुडघ|முழங்கா|మోకా|ಮಂಡಿ|ಮೊಣಕಾ|മുട്ട|হাঁটু|ઘૂંટણ|ਗੋਡ/i, neck: /gardan|neck|गर्दन|मान |கழுத்|మెడ|ಕುತ್ತಿಗೆ|കഴുത്ത്|ঘাড়|ગરદન|ਗਰਦਨ|ਧੌਣ/i, shoulder: /kandh|shoulder|कंध|खांद|தோள்|భుజ|ಭುಜ|തോള|কাঁধ|ખભ|ਮੋਢ/i, elbow: /kohni|kohani|elbow|कोहनी|कोपर/i, wrist: /kalai|wrist|कलाई|मनगट/i, ankle: /takhn|ankle|टखन|घोट/i, hip: /kulh|koolh|\bhips?\b|कूल्ह/i, back: /kamar|peeth|\bback\b|कमर|पीठ|पाठ|முதுகு|నడుము|ಬೆನ್ನು|നടുവ|কোমর|પીઠ|ਪਿੱਠ/i };
const RED = /chest|dizz|faint|breath|सीने|छाती|चक्कर|बेहोश|साँस नहीं|सांस नहीं|மயக்க|நெஞ்சு|ఛాతీ|ಎದೆ|നെഞ്ച|বুকে|છાતી|ਛਾਤੀ/i;
const placeIn = (t) => Object.keys(PLACE).find((k) => PLACE[k].test(t)) || "";
// today's state, as the planner wants it
export const state = (d = day()) => ({ mood: store.mood(d), pains: store.pains, swaps: store.swaps(d) });
function chosen(what, me, today) {
  const [kind, id] = (what || "").split("-");
  if (kind === "q" && QUICK[id]) return { sets: session(QUICK[id].moves, me, store.log, today, state()), name: QUICK[id].name };
  if (kind === "ease" && JOINTS[id]) return { sets: gentle(id, resting(me, store.log, today, store.pains)).map((m) => ({ id: m, target: MOVE[m].base[0], sets: 1, why: "", calm: true })), name: `Kind to your ${JOINTS[id].toLowerCase()}`, from: "/today" };
  if (kind === "c" && store.mine[+id]) return { sets: session(store.mine[+id].moves, me, store.log, today, state()).map((m) => ({ ...m, sets: 2 })), name: store.mine[+id].name };
  if (kind === "s" && STYLES[id]) { const n = Math.min(2, Math.max(0, +what.split("-")[2] || 0)), r = STYLES[id].levels[n]; return { sets: session(r.moves, me, store.log, today, state(), n, r.sets, !!STYLES[id].calm), name: `${STYLES[id].name}: ${r.name}`, from: "/style/" + id }; }
  if (kind === "play" && PLAY[+id]) return { sets: play(PLAY[+id].moves, +id, PLAY[+id].sets), name: PLAY[+id].name, kid: true };
  if (kind === "k" && KIDS[id]) return { sets: play([id]), name: "Mini's try", kid: true, only: id };
  if (MOVE[what]) return { sets: [{ id: what, target: 5, sets: 1, why: "A quick try" }], only: what };
  return { sets: plan(me, store.log, today, state()).all };
}

export function workout(view, go, what0) {
  const me = store.me, today = day(), { sets, only, name, kid, from } = chosen(what0, me, today);
  const actor = kid ? "mini" : who(), called = (id) => (kid ? KIDS[id][0] : MOVE[id].name), howto = (id) => (kid ? "kid_" : "how_") + id, away = kid ? "/kids" : from || (only ? "/moves/" + only : name ? "/moves" : "/today");
  const g = kid ? "sky" : COACH[who()].ground;
  const st = { live: true, cam: false, ears: false, i: 0, set: 0, n: 0, target: 0, phase: "check", counter: null, depth: 0, points: null, seenAt: 0, repAt: 0, tipAt: 0, fix: null, bad: 0, clean: 0, wrong: {}, begun: 0, results: [], excuses: [], inSet: 0, pain: [], paused: false };
  let stream = null, video, draw, face, lock = null, wakeUp = null, signal = null, leave = null, turns = 0;

  document.body.className = "dark";
  view.innerHTML = `<div class="gym ${g}"><div class="eye"><video playsinline muted></video><canvas></canvas><div class="what"><div id="what"></div><span class="hr" id="hr" hidden></span><button class="x" id="end">End</button></div><div class="fix" id="fix" hidden></div><div class="num" id="num" aria-live="off"></div><div class="live" id="live" hidden></div><div class="bars" id="bars" hidden><i></i></div><div class="tell" id="tell"></div></div>
    <div class="led ${g}"><canvas class="fig"></canvas><div class="side"><p class="cap" id="cap" aria-live="polite"></p><div class="acts"><button class="mic" id="mic" aria-label="Tell the coach something">${MIC}</button><button class="btn small" id="ease" hidden>Gentler version</button><button class="link" id="skip" hidden>Skip</button></div></div></div></div>`;
  const gym = $(".gym", view), led = $(".led", view), num = $("#num", view), cap = $("#cap", view), tell = $("#tell", view), mic = $("#mic", view), skip = $("#skip", view), ease = $("#ease", view), fixed = $("#fix", view), bar = $("#bars i", view);
  video = $("video", view); draw = $(".eye canvas", view); face = fig($(".led .fig", view), { colours: hues(g), layers: 3 });
  gym.style.background = "var(--ink)"; gym.style.color = "var(--cream)";

  // ---- heart: only with a watch or strap sending, never for children ----
  let hotSince = 0, hotSaid = 0, eased = false, coldSince = 0;
  const beat = () => {
    const el = $("#hr", view); if (!el || kid) return; el.hidden = !beating(); if (el.hidden) { hotSince = 0; return; }
    const z = zone(heart.bpm, store.me?.age), now = performance.now(); el.innerHTML = `<b>${heart.bpm}</b>${z === null ? "bpm" : ZONES[z][0]}`; el.classList.toggle("hot", z === 4);
    if (z === null || st.phase !== "set" || st.paused) { hotSince = coldSince = 0; return; }
    hotSince = z === 4 ? hotSince || now : 0; coldSince = z < 2 && MOVE[sets[st.i].id].part === "cardio" ? coldSince || now : 0; if (voice.busy || st.hearing) return;
    if (hotSince && now - hotSince > 6000 && now - hotSaid > 25000) { hotSaid = now; speak("heart_high"); }
    else if (!eased && coldSince && now - coldSince > 14000 && (store.me?.age || 99) < 60) { eased = true; speak("heart_easy"); }
  };
  if (!kid) heart.on.add(beat); const beats = setInterval(beat, 2000);
  const show = (t, said) => { cap.innerHTML = said ? `<i>You: ${esc(said)}</i>${esc(t)}` : esc(t); };
  const speak = async (key, o) => { show(await text(key)); return line(key, o); };
  const number = (n, small = "") => {
    num.innerHTML = n === "" ? "" : `${n}${small ? `<small>${small}</small>` : ""}`;
    num.classList.toggle("long", String(n).length > 1 || !!small);
    const k = Math.min(10, typeof n === "number" ? n : 0);
    num.style.textShadow = Array.from({ length: k }, (_, i) => `${-(i + 1) * 0.022}em ${-(i + 1) * 0.022}em 0 ${LAYERS[i % LAYERS.length]}`).join(",") || "none";
    if (n !== "") num.setAttribute("aria-label", `${n}${small}`);
  };
  // After every rep: how it was, how long it took, clean reps so far and the energy used. Never for children.
  const live = $("#live", view);
  function insight(note) {
    if (kid) return; const done = st.results.map((m, i) => ({ id: m.id, total: m.sets.reduce((a, b) => a + b, 0) + (i === st.results.length - 1 && st.phase === "set" ? st.n : 0) })), kcal = energy(done, store.weight.at(-1)?.kg), all = st.clean + st.bad;
    const box = (b, small, t) => `<div><b>${b}${small ? `<small>${small}</small>` : ""}</b><span>${t}</span></div>`; live.hidden = false;
    live.innerHTML = `${note ? `<p>${esc(note)}</p>` : ""}${kcal >= 0.05 ? box(kcal.toFixed(1), "", "kcal, roughly") : ""}${st.took ? box(st.took.toFixed(1), "s", "that rep") : ""}${st.cam && st.clean ? box(Math.round((100 * st.clean) / all), "%", MOVES[sets[st.i].id].hold ? "good form" : "clean reps") : ""}`;
  }
  const what = () => { const m = sets[st.i]; $("#what", view).innerHTML = m ? `${esc(called(m.id))}<small>${m.kind === "warm" ? "Warm-up" : m.kind === "cool" ? "Cool-down" : m.sets > 1 ? `Set ${st.set + 1} of ${m.sets}` : name ? esc(name) : "One set"}</small>` : ""; };
  const layout = (id) => led.classList.toggle("low", LYING.has(id));
  const act = (id, ...o) => { face.who = actor; face.loop(id, ...o); }; // the one who shows the move
  const press = (sel) => new Promise((r) => (wakeUp = r)).then((v) => { wakeUp = null; return v; });

  // ---- camera ----
  function paint(points) {
    const w = (draw.width = video.videoWidth || 480), h = (draw.height = video.videoHeight || 640), x = draw.getContext("2d");
    if (!points) return;
    const t = Math.max(4, w * 0.014); x.lineCap = "round"; x.lineWidth = t;
    [[LAYERS[1], 2], [LAYERS[0], 1], ["#FFF6E3", 0]].forEach(([c, k]) => {
      x.strokeStyle = c; x.beginPath();
      for (const [a, b] of BONES) { const p = points[a], q = points[b]; if ((p.visibility ?? 1) < 0.45 || (q.visibility ?? 1) < 0.45) continue; x.moveTo(p.x * w + k * t * 0.8, p.y * h - k * t * 0.8); x.lineTo(q.x * w + k * t * 0.8, q.y * h - k * t * 0.8); }
      x.stroke();
    });
    if (st.fix) mark(x, points, w, h, t);
  }
  // Lights up the part to move, with an arrow for which way. Green once it is right.
  function mark(x, points, w, h, t) {
    const { at, way } = SHOW[st.fix.tip] || {}, now = performance.now(); if (!at) return;
    const mid = at.reduce((a, n) => a + points[P[n]].x, 0) / at.length;
    const hue = st.fix.ok ? "#19E3A2" : "#FF3B2E", pulse = 1 + 0.18 * Math.sin(now / 130);
    x.lineWidth = t * 1.1; x.strokeStyle = x.fillStyle = hue;
    for (const n of at) {
      const p = points[P[n]]; if ((p.visibility ?? 1) < 0.4) continue; const cx = p.x * w, cy = p.y * h, r = t * 4.4 * pulse;
      x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); if (st.fix.ok) continue;
      const [dx, dy] = way === "up" ? [0, -1] : way === "down" ? [0, 1] : [p.x < mid ? -1 : 1, 0], a = r + t, b = a + t * 6;
      x.beginPath(); x.moveTo(cx + dx * a, cy + dy * a); x.lineTo(cx + dx * b, cy + dy * b); x.stroke();
      x.beginPath(); x.moveTo(cx + dx * (b + t * 3), cy + dy * (b + t * 3)); x.lineTo(cx + dx * b + dy * t * 2.4, cy + dy * b + dx * t * 2.4); x.lineTo(cx + dx * b - dy * t * 2.4, cy + dy * b - dx * t * 2.4); x.fill();
    }
  }
  function correct(tip, ok = false) { // on the screen, until it is fixed or a few seconds pass
    st.fix = tip ? { tip, ok, at: performance.now() } : null; fixed.hidden = !tip; fixed.classList.toggle("ok", ok); fixed.textContent = tip ? (ok ? "That's it!" : FIX[tip]) : "";
  }
  let last = -1;
  function look() {
    if (!st.live || !st.cam) return;
    if (video.readyState >= 2 && video.currentTime !== last && pose) {
      last = video.currentTime; const now = performance.now();
      try { st.points = pose.detectForVideo(video, now).landmarks[0] || null; } catch { st.points = null; }
      paint(st.points); if (st.phase === "set" && !st.paused) see(now);
    }
    (video.requestVideoFrameCallback ? (f) => { let once = false; const run = () => { if (!once) { once = true; f(); } }; video.requestVideoFrameCallback(run); setTimeout(run, 400); } : requestAnimationFrame)(look);
  }
  function see(now) {
    const m = sets[st.i], r = st.counter.see(st.points, video.videoWidth / video.videoHeight || 0.75, now);
    if (r.visible && !r.wrongWay) {
      st.seenAt = now; st.depth = r.depth; bar.style.transform = `scaleY(${r.depth.toFixed(2)})`;
      if (!MOVES[m.id].hold && !st.facing) { // follows the person, without copying every small wobble of the tracking
        if (st.near === null || Math.abs(r.depth - st.near) > 0.045) st.near = st.near === null ? r.depth : st.near + (r.depth - st.near) * 0.4;
        face.who = actor; face.at(m.id, st.near, r.at);
      }
    }
    const tip = kid ? null : r.tip || (r.almost && LOWER.has(m.id) ? "low" : null); // children are cheered on, never corrected
    if (r.almost && tip === "low" && !r.counted) { st.took = Math.min(9.9, (now - st.repAt) / 1000); insight("Not counted: go lower"); st.repAt = now; }
    if (tip) { st.wrong[tip] = (st.wrong[tip] || 0) + 1; st.badRep = true; correct(tip); }
    else if (st.fix && now - st.fix.at > (st.fix.ok ? 1300 : 7000)) correct(null);
    if (r.counted) {
      if (st.badRep) st.bad++; else { st.clean++; if (st.fix && !st.fix.ok) { correct(st.fix.tip, true); if (!MOVES[m.id].hold && st.target - st.n > 3 && !voice.busy) { st.praised = true; } } }
      const m2 = MOVE[m.id], held = !!MOVES[m.id].hold; st.took = held ? 0 : Math.min(9.9, (now - st.repAt) / 1000);
      const note = held ? "" : st.badRep ? `Rep ${st.n + 1}: ${FIX[st.fix?.tip]?.toLowerCase() || "nearly"}` : st.took < m2.pace * 0.45 ? `Rep ${st.n + 1}: good, now slower` : `Rep ${st.n + 1}: clean`;
      st.badRep = false; rep(now); insight(note); return;
    }
    if (voice.busy || now - st.tipAt < (tip ? 3800 : 6500)) return;
    const nag = tip || (now - st.seenAt > 4000 ? "lost" : null) || (now - Math.max(st.repAt, st.seenAt - 1e9) > 11000 && !MOVES[m.id].hold ? "quiet" : null);
    if (nag) { st.tipAt = now; if (nag === "quiet") st.repAt = now; speak(nag); }
  }
  function rep(now) {
    st.n++; st.repAt = now; number(st.n); face.bump(); knock(st.n >= st.target);
    const left = st.target - st.n, secs = MOVE[sets[st.i].id].unit === "seconds";
    if (left <= 0) { wakeUp?.("full"); return; }
    if (st.hearing) return; // never talk over the person
    if (st.praised) { st.praised = false; speak("better"); return; }
    if (left === 1 && !secs) speak("more"); else if (left === 2 && !secs && st.target > 5) speak("lasttwo");
    else if (st.n === Math.floor(st.target / 2) && st.target >= 8) speak("half");
    else if (!secs || st.n % 5 === 0) count(st.n);
  }

  // ---- excuses ----
  // The coach stops the demonstration, turns to the person and talks to them, then goes back to the move.
  function turn(until, mood) {
    const mine = ++turns, m = sets[st.i]; if (kid || st.phase !== "set") return; st.facing = true; face.who = who(); face.mood = mood; face.still("face-" + mood);
    Promise.resolve(until).then(() => wait(250)).then(() => {
      if (mine !== turns) return; st.facing = false; face.mood = "calm"; if (!st.live || st.phase !== "set") return;
      if (MOVES[m.id].hold) act(m.id, undefined, true); else if (!st.cam) act(m.id, MOVE[m.id].pace * (MOVES[m.id].each ? 2 : 1));
    });
  }
  async function answer(o, loose) {
    const m = sets[st.i], inSet = st.phase === "set";
    let r; try { r = await talk({ ...o, move: inSet ? MOVE[m.id].say : "", done: st.n, target: st.target, excuses: st.inSet, past: store.excuses.slice(-4).map((x) => x.text) }); } catch (e) { if (!loose) toast(e.message); return; }
    if (!st.live || !r.heard || (loose && (r.kind === "other" || /^[\d\s.,।]*$/.test(r.heard) || r.heard.length < 4))) return;
    show(r.say, r.heard); turn(say(r.say, { now: true }), r.do === "stop" || r.do === "rest" ? "care" : "calm"); st.repAt = performance.now(); st.tipAt = performance.now();
    if (r.do === "stop") { st.pain.push(r.heard); correct(null); wakeUp?.("pain"); return; }
    if (["tired", "busy", "bored", "later", "quit"].includes(r.kind)) { st.excuses.push({ at: Date.now(), text: r.heard, kind: r.kind, move: inSet ? m.id : "", did: r.do, need: r.do === "push" ? st.target : st.n + (r.more || 0) }); st.inSet++; }
    if (!inSet || st.phase !== "set") return;
    if (r.do === "deal" || r.do === "last") { st.target = Math.min(st.target, st.n + r.more); st.last = r.do === "last"; what(); }
    if (r.do === "rest") wakeUp?.("full");
    if (r.do === "end") wakeUp?.("end");
  }
  mic.onclick = async () => {
    wake(); if (signal && !signal.loose) { signal.stop?.(); return; }
    signal?.cancel?.(); hush(); const s = (signal = {}); mic.classList.add("on"); st.hearing = true;
    try { const a = await record({ signal: s, onlevel: (v) => mic.style.setProperty("--v", v) }); st.hearing = false; mic.classList.remove("on"); if (signal === s) signal = null; if (a) await answer({ audio: a }); }
    catch { toast("The microphone is blocked. Allow it in your browser to talk to your coach."); signal = null; }
    finally { st.hearing = false; mic.classList.remove("on"); }
  };
  async function listen() { // hands-free: hears an excuse without a tap
    while (st.live && st.ears) {
      if (st.phase !== "set" || signal || voice.busy || st.paused) { await wait(120); continue; }
      const s = (signal = { loose: true });
      try { const a = await record({ signal: s, wait: 4000, longest: 7000, quiet: () => voice.busy, onspeech: () => (st.hearing = true), onlevel: (v) => mic.style.setProperty("--v", v) }); if (signal === s) signal = null; st.hearing = false; if (a) await answer({ audio: a }, true); }
      catch { st.ears = false; if (signal === s) signal = null; }
    }
  }

  // ---- the flow ----
  async function start() {
    layout(sets[0].id); face.who = who(); face.still("face-calm"); $("#num", view).textContent = ""; skip.hidden = true; mic.hidden = true;
    voice.onlevel = (l) => { if (face.who !== "mini" && (st.facing || (st.phase !== "set" && st.phase !== "how"))) face.talk(l); };
    tell.innerHTML = `<h1 class="mid">${kid ? "Can I play too?" : only ? `Try ${plural(5, "rep")} of ${esc(MOVE[only].say)}` : "Can I watch you?"}</h1><p class="lede">${kid ? "Ask a grown-up to prop the phone up, two big steps away, and to stay close. The picture stays on this device, and the microphone stays off." : "I count through your camera. The picture stays on this device. Prop the phone up, two big steps away."}</p><label class="tick"><input type="checkbox" id="ears" checked>Hear my excuses as I go</label><button class="btn" id="cam">Use the camera</button><button class="link" id="nocam">Go without it</button>`;
    show(kid ? `${only ? called(only) : name}. Mini shows you how.` : only ? "Five. That's all I ask." : name ? `${name}. ${plural(sets.length, "move")}, no breaks for excuses.` : `${plural(sets.length, "move")} today, stretches included. Ready when you are.`);
    const ears = $("#ears", view); if (kid) ears.closest("label").remove();
    const pick = new Promise((r) => { $("#cam", view).onclick = () => r(true); $("#nocam", view).onclick = () => r(false); });
    const cam = await pick; if (!st.live) return; wake();
    const wantEars = !kid && ears.checked;
    navigator.wakeLock?.request("screen").then((l) => (st.live ? (lock = l) : l.release())).catch(() => {});
    if (cam) {
      tell.innerHTML = `<h1 class="mid">Opening my eyes…</h1><p class="lede">The first time takes a few seconds.</p>`;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } });
        if (!st.live) return stop(); video.srcObject = stream; await video.play(); await eyes(); if (!st.live) return stop();
        st.cam = true; view.scrollTop = 0; $("#bars", view).hidden = false; look();
      } catch (e) { console.warn(e); toast(e.name === "NotAllowedError" ? "The camera is blocked, so follow my pace instead." : "No camera here, so follow my pace instead."); stream?.getTracks().forEach((t) => t.stop()); }
    }
    if (wantEars) { try { await openMic(); st.ears = true; listen(); } catch { toast("The microphone is blocked. I'll do the talking."); } }
    if (!st.live) return stop();
    mic.hidden = !!kid; tell.hidden = true; gym.classList.toggle("solo", !st.cam); st.begun = Date.now(); begin();
    if (kid) { face.best("star"); await speak("kid_hello", { now: true }); await wait(200); if (!st.live) return; }
    let last = "", part = only || name ? "none" : "";
    for (st.i = 0; st.i < sets.length && st.live; st.i++) {
      const k = sets[st.i].kind || "main"; if (part !== "none" && k !== part) { part = k; st.phase = "how"; st.set = 0; what(); layout(sets[st.i].id); if (st.i || k === "warm") { face.still("face-calm"); await speak(k, { now: true }); await wait(200); if (!st.live) return; } }
      last = await move(sets[st.i]); if (!st.live) return; if (last === "pain" || last === "end") break; }
    finish(last);
  }
  async function move(m) {
    const secs = MOVE[m.id].unit === "seconds"; layout(m.id); warm(actor, m.id); st.set = 0; what(); number("");
    fetchAhead([...(secs ? [5, 10, 15, 20, 25, 30, 35, 40, 45] : Array.from({ length: Math.min(30, m.target) }, (_, i) => i + 1)).filter((n) => n < m.target)]);
    let mine = { id: m.id, target: m.target, sets: [], clean: 0, bad: 0, wrong: {}, kind: m.kind }; st.results.push(mine);
    st.phase = "how"; act(m.id); skip.hidden = false; skip.textContent = "Skip";
    skip.onclick = () => wakeUp?.("skip");
    if ((await Promise.race([speak(howto(m.id), { now: true }).then(() => wait(voice.muted || voice.trouble ? 3500 : 250)), press()])) === "pain") return "pain";
    for (st.set = 0; st.set < m.sets && st.live; st.set++) {
      what(); st.n = 0; st.target = m.target; st.inSet = 0; st.last = false; st.counter = new Counter(m.id); st.bad = st.clean = 0; st.took = 0; st.wrong = {}; st.badRep = false; st.near = null; st.facing = false; correct(null); number("");
      if (st.cam) { st.phase = "frame"; if (!(await placed(m))) { if (!st.live) return ""; } }
      st.phase = "ready"; hush(); speak("three"); for (const n of [3, 2, 1]) { number(n); num.style.textShadow = "none"; await wait(750); if (!st.live) return ""; }
      live.hidden = true; number(0, `/${st.target}`); st.phase = "set"; st.repAt = st.seenAt = performance.now(); st.tipAt = st.repAt - 4500; // the first bad rep gets a word straight away
      skip.textContent = "Done"; if (secs) { act(m.id, undefined, true); if (st.cam || m.target > 12) speak("hold"); }
      const until = press(); if (!st.cam) pace(m);
      const why = await until; if (!st.live) return "";
      st.phase = "after"; correct(null); mine.clean += st.clean; mine.bad += st.bad; for (const [k, n] of Object.entries(st.wrong)) mine.wrong[k] = (mine.wrong[k] || 0) + n; signal?.loose && signal.cancel?.(); bar.style.transform = "scaleY(0)";
      if (!st.cam && why === "skip") st.n = Math.min(st.n, st.target);
      mine.sets.push(st.n); for (const x of st.excuses.splice(0)) store.addExcuse({ at: x.at, text: x.text, kind: x.kind, move: x.move, won: x.did === "push" || x.did === "deal" || x.did === "last" ? st.n >= x.need : false });
      if (why === "pain" || why === "end") return why;
      if (st.last) { return "end"; }
      const lastSet = st.set === m.sets - 1, lastMove = st.i === sets.length - 1;
      if (lastSet && lastMove) return "done";
      const soft = !lastSet && st.bad > st.clean && easier(m.id), got = await rest(lastSet ? sets[st.i + 1] : m, lastSet, soft); if (got === "pain" || got === "end") return got;
      if (got === "ease") { // the same number of sets, with the gentler move
        m = { ...m, id: soft, target: Math.min(m.target, MOVE[soft].base[1]), sets: m.sets - st.set - 1 }; mine = { id: m.id, target: m.target, sets: [], clean: 0, bad: 0, wrong: {}, kind: m.kind }; st.results.push(mine); st.set = -1; sets[st.i] = m; warm(who(), m.id); layout(m.id);
        st.phase = "how"; face.loop(m.id); await speak("how_" + m.id, { now: true }); continue;
      }
      st.phase = "how"; act(m.id);
    }
    return "done";
  }
  async function placed(m) { // waits until the whole body is in the picture
    const lying = MOVES[m.id].lying; let good = 0, told = performance.now() - 5200, out = null; skip.textContent = "Start anyway"; press().then((v) => (out = v));
    act(m.id); show(facing(m.id, lying));
    while (st.live && !out) {
      const f = framing(st.points, lying); good = f === "good" ? good + 1 : 0; if (good > 7) break;
      if (f !== "good" && !voice.busy && performance.now() - told > 8000) { told = performance.now(); speak(lying ? "frame_low" : "frame"); }
      await wait(100);
    }
    if (good > 7) await speak("ready", { now: true });
    wakeUp = null; return true;
  }
  async function pace(m) { // no camera: the coach sets the rhythm and the person follows
    const each = MOVE[m.id].pace * 1000, mySet = st.set, myMove = st.i; // two counted sides make one round of the film
    if (MOVE[m.id].unit === "reps") act(m.id, (each / 1000) * (MOVES[m.id].each ? 2 : 1));
    while (st.live && st.phase === "set" && st.set === mySet && st.i === myMove) { await wait(each); if (st.live && st.phase === "set" && st.set === mySet && st.i === myMove && !st.paused) { rep(performance.now()); insight(); } }
  }
  async function rest(next, change, soft) {
    st.phase = "rest"; const good = st.clean + st.bad; insight(`That set: ${st.n} ${MOVE[sets[st.i].id].unit === "seconds" ? "seconds" : st.n === 1 ? "rep" : "reps"}${st.cam && good ? `, ${st.clean} clean` : ""}`); const secs = next.kind || sets[st.i].kind || next.calm ? 8 : me.level > 1 ? 30 : 25; face.stop(); face = fig($(".led .fig", view), { colours: hues(g), who: actor }); face.mood = "proud"; if (kid) face.best("star"); else face.still("face-proud"); led.classList.remove("low");
    speak(kid ? "kid_yay" : soft ? "gentler" : st.clean >= 5 && !st.bad ? "clean" : "setdone"); skip.textContent = "Skip the rest"; let out = null; press().then((v) => (out = v)); ease.hidden = !soft; if (soft) { ease.textContent = `Do ${MOVE[soft].say} instead`; ease.onclick = () => wakeUp?.("ease"); }
    for (let s = secs; s > 0 && st.live && !out; s--) { number(s); num.style.textShadow = "none"; $("#what", view).innerHTML = `Rest<small>Next: ${esc(called(next.id))}, ${next.target}</small>`; for (let k = 0; k < 10 && !out && st.live; k++) await wait(100); }
    if (!kid && !out && st.live && beating() && zone(heart.bpm, store.me?.age) >= 3) { speak("heart_wait"); for (let s = 0; s < 40 && st.live && !out && beating() && zone(heart.bpm, store.me?.age) >= 2; s++) { number(heart.bpm); num.style.textShadow = "none"; $("#what", view).innerHTML = "Rest<small>Waiting for your heart to settle</small>"; await wait(1000); } }
    wakeUp = null; ease.hidden = true; skip.hidden = true; number(""); if (!st.live) return ""; if (out !== "pain" && out !== "end") { layout(next.id); if (!kid && !change && out !== "ease") speak("resume", { now: true }); }
    face.mood = "calm"; return out;
  }
  function stop() { st.live = false; heart.on.delete(beat); clearInterval(beats); st.cam = false; st.ears = false; signal?.cancel?.(); wakeUp?.(""); voice.onlevel = null; stream?.getTracks().forEach((t) => t.stop()); closeMic(); lock?.release().catch(() => {}); lock = null; face?.stop(); }
  // Something hurts: the set is over, but the coach stays. The camera keeps showing the person while they talk it through.
  function settle() { heart.on.delete(beat); clearInterval(beats); st.ears = false; signal?.cancel?.(); closeMic(); face.stop(); }
  function care(place) {
    st.phase = "care"; number(""); live.hidden = true; $("#bars", view).hidden = true; $("#hr", view).hidden = true; $("#what", view).innerHTML = "Set stopped<small>Sit down. I'm still here.</small>";
    gym.classList.add("care"); led.className = "led teal"; leave = pain(led, place, go, true);
  }
  function finish(why) {
    const moves = st.results.filter((m) => m.sets.length).map((m) => ({ id: m.id, target: m.target, done: Math.round(m.sets.reduce((a, b) => a + b, 0) / m.sets.length), total: m.sets.reduce((a, b) => a + b, 0), best: Math.max(...m.sets), kind: m.kind, ...(stream && m.clean + m.bad > 2 ? { form: Math.round((100 * m.clean) / (m.clean + m.bad)), fix: Object.entries(m.wrong).sort((a, b) => b[1] - a[1])[0]?.[0] || "" } : {}) }));
    const hurt = why === "pain", said = st.pain.join(" "), here = hurt && st.cam && !RED.test(said), hr = pulse(end(), store.me?.age); if (here) settle(); else stop(); if (!hurt) hush();
    if (kid) { const n = moves.filter((m) => m.total > 0).length; if (!n) { go("/kids"); return; } store.addStars(n); go("/done", { kid: true, name, moves, stars: n, finished: why === "done" }); return; }
    const some = moves.some((m) => m.total > 0), x = { day: today, at: Date.now(), moves, pain: [], finished: why === "done" && moves.every((m) => m.total > 0), camera: !!stream, mins: Math.max(1, Math.round((Date.now() - (st.begun || Date.now())) / 60000)), extra: !!name, name, ...(hr && !kid ? { hr } : {}) };
    if (!only && some) store.addDay(x);
    if (here) { care(placeIn(said)); return; }
    if (hurt) { go("/pain/" + (RED.test(said) ? "red" : placeIn(said))); return; }
    if (!some) { toast("Nothing done, so nothing noted. I'm still here."); go(only ? `/moves/${only}` : "/today"); return; }
    go("/done", { ...x, only });
  }
  $("#end", view).onclick = () => { if (st.phase === "care") { go("/today"); return; } if (st.phase === "check" || !st.results.some((m) => m.sets.length || st.n)) { stop(); hush(); go(away); return; } if (st.phase === "set" && st.results.length) st.results.at(-1).sets.push(st.n); finish("end"); };
  start();
  window.gym = st; // handy in the browser console
  return () => { leave?.(); if (st.live) { stop(); hush(); } };
}
