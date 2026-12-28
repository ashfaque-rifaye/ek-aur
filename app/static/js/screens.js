import { $, $$, esc, fig, hues, who, ground, COACH, LANGS, MIC, toast, plural } from "./ui.js";
import { store } from "./store.js";
import { MOVE, plan, streak, totals, week, lastDays, day, next } from "./plan.js";
import { LAYERS, LYING, FRAMES } from "./figure.js";
import { say, line, wake, hush, voice, record, talk, closeMic, text } from "./sound.js";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const unit = (id) => (MOVE[id].unit === "seconds" ? "sec" : "");
const tidyUp = (figs) => () => { voice.onlevel = null; hush(); closeMic(); figs.forEach((f) => f.stop()); };
export const STEPS = {
  squat: ["Stand with your feet as wide as your shoulders.", "Sit back as if there's a chair behind you. Chest up.", "Stop when your thighs are level, then push up through your heels."],
  lunge: ["Hands on your hips. Take one big step forward.", "Drop your back knee until it almost touches the floor.", "Push back to standing, then switch legs."],
  pushup: ["Hands under your shoulders, body in one straight line.", "Bend your elbows and lower your chest close to the floor.", "Push the floor away. Too hard? Do them on your knees."],
  bridge: ["Lie on your back, knees bent, feet flat.", "Lift your hips until shoulders, hips and knees make a line.", "Squeeze for a second, then lower slowly."],
  jack: ["Stand tall with your arms by your sides.", "Jump your feet out and swing your arms up.", "Jump back in. Land softly, knees a little bent."],
  knees: ["Stand tall and pull your stomach in.", "Run on the spot, bringing each knee to hip height.", "Stay on the front of your feet and keep breathing."],
  plank: ["Elbows under your shoulders, toes on the floor.", "Make one straight line from head to heels.", "Squeeze your stomach. Breathe. Don't let your hips drop."],
};
const WRONG = { squat: ["Knees caving in", "Push them out, over your toes."], pushup: ["Hips sagging", "Squeeze your stomach and seat."], lunge: ["Leaning forward", "Keep your chest over your hips."] };

export function today(view) {
  const me = store.me, now = day(), here = store.log.filter((x) => x.day === now), done = here.length > 0, hurt = here.some((x) => x.pain?.length), whole = here.some((x) => x.finished), p = done ? next(me, store.log, now) : plan(me, store.log, now), g = ground(), n = streak(me, store.log, now), wd = DAYS[new Date().getDay()];
  document.body.className = g;
  const key = done ? (whole && !hurt ? "win" : "short") : p.comeback ? "comeback" : p.restDay && store.log.length ? "rest" : "hello";
  view.innerHTML = `<section class="page today ${g}"><div class="top"><div><h1 class="big stack">${hurt ? "Rest now." : done ? "Done." : p.restDay ? "Rest." : wd + "."}</h1><p class="bubble right" id="bubble"></p></div><canvas class="fig" aria-hidden="true"></canvas></div>
    <div><h2 class="mid">${done ? `Next: ${DAYS[new Date(p.day + "T12:00").getDay()]}` : `${esc(me.name || "You")}, ${p.minutes} minutes`}</h2><ul class="planlist" style="margin-top:14px">${p.moves.map((m) => `<li><canvas data-m="${m.id}" aria-hidden="true"></canvas><b>${MOVE[m.id].name}</b><small>${esc(m.why)}</small><span class="n"><i>${m.sets} ×</i>${m.target}<i style="margin:0 0 0 .1em">${unit(m.id)}</i></span></li>`).join("")}</ul></div>
    ${hurt ? "" : `<div><a class="btn wide" href="#/go" id="start">${done ? "Go again" : p.restDay ? "Train anyway" : "Start"}</a></div>`}
    <div class="rest"><h2 class="mid" style="margin-bottom:16px">${n ? `${plural(n, "day")} in a row` : "Your week"}</h2><ul class="week">${week(me, store.log, now).map((d, i) => `<li class="${d.done ? "done" : ""} ${d.planned ? "planned" : ""} ${d.today ? "now" : ""}"><span></span>${"MTWTFSS"[i]}<i class="sr">${d.done ? "done" : d.planned ? "planned" : "rest day"}</i></li>`).join("")}</ul></div></section>`;
  const f = fig($(".fig", view), { colours: hues(g), layers: Math.min(6, 2 + n) }); f.mood = hurt ? "care" : done ? "proud" : "calm"; f.still("face-" + f.mood); voice.onlevel = (l) => f.talk(l);
  const small = $$("[data-m]", view).map((c) => { const s = fig(c, { layers: 2, colours: hues(g), spread: 0.05, anchor: "middle" }); s.at(c.dataset.m, 1); return s; });
  text(key).then((t) => { const b = $("#bubble", view); if (b) b.textContent = t; });
  const go = $("#start", view); if (go) go.onclick = () => wake();
  $(".top", view).onclick = () => { wake(); line(key, { now: true }); };
  return tidyUp([f, ...small]);
}

export function moves(view) {
  document.body.className = "cream"; const grounds = ["marigold", "pink", "teal", "dark"];
  view.innerHTML = `<section class="page cream"><h1 class="big stack">Seven moves.</h1><p class="lede" style="margin-top:16px">No equipment. Open one to see it done right, then try five.</p><div class="moves">${Object.entries(MOVE).map(([id, m], i) => `<a class="${grounds[i % 4]}" href="#/moves/${id}"><b>${m.name}</b><small>${m.works}</small><canvas data-m="${id}" data-g="${grounds[i % 4]}"></canvas></a>`).join("")}</div></section>`;
  const figs = $$("canvas", view).map((c, i) => fig(c, { who: i % 2 ? "tara" : "arjun", colours: hues(c.dataset.g), layers: 3, spread: 0.045 }));
  const eye = new IntersectionObserver((es) => es.forEach((e) => { const f = figs[$$("canvas", view).indexOf(e.target)]; if (e.isIntersecting) f.loop(e.target.dataset.m); else f.play = null; }), { rootMargin: "80px" });
  $$("canvas", view).forEach((c) => eye.observe(c));
  return () => { eye.disconnect(); figs.forEach((f) => f.stop()); };
}

export function move(view, id) {
  if (!MOVE[id]) { location.hash = "#/moves"; return () => {}; }
  const m = MOVE[id], g = ground(), bad = WRONG[id]; document.body.className = g;
  view.innerHTML = `<section class="page how ${g}"><div class="side"><canvas class="film" aria-label="${COACH[who()].name} doing a ${m.name.toLowerCase()}" role="img"></canvas></div>
    <div style="display:grid;gap:22px"><div><a href="#/moves" class="link">All moves</a><h1 class="big stack" style="margin-top:18px">${m.name}</h1><p class="lede" style="margin-top:14px">${m.works}</p></div><ol>${STEPS[id].map((s) => `<li>${s}</li>`).join("")}</ol>
    <div style="display:flex;gap:22px;flex-wrap:wrap;align-items:center"><a class="btn" href="#/go/${id}" id="try">Try ${id === "plank" ? "5 seconds" : "five"}</a><button class="link" id="tell">Tell me how</button></div></div>
    ${bad ? `<div class="pair"><figure class="teal"><figcaption>Right<span>${id === "squat" ? "Knees follow your toes." : id === "pushup" ? "One straight line." : "Tall, eyes ahead."}</span></figcaption><canvas data-n="${id}-${FRAMES[id] - 1}"></canvas></figure><figure class="dark"><figcaption>${bad[0]}<span>${bad[1]}</span></figcaption><canvas data-n="${id}-wrong"></canvas></figure></div>` : ""}</section>`;
  const f = fig($(".film", view), { colours: hues(g), layers: 4 }); f.loop(id, 3);
  const small = $$("[data-n]", view).map((c, i) => { const s = fig(c, { colours: i ? ["#F2382C", "#F2382C"] : hues("teal"), layers: 2 }); s.still(c.dataset.n); return s; });
  $("#tell", view).onclick = () => { wake(); line("how_" + id, { now: true }); }; $("#try", view).onclick = () => wake();
  return tidyUp([f, ...small]);
}

export function chat(view) {
  const g = ground(), c = COACH[who()]; document.body.className = g;
  view.innerHTML = `<section class="talkpage ${g}"><canvas class="fig" aria-hidden="true"></canvas><div class="words" aria-live="polite"><p class="heard" id="heard"></p><p class="said" id="said">Tell me anything. An excuse, a win, a question about a move.</p></div><form><button type="button" class="mic" id="mic" aria-label="Talk to ${c.name}">${MIC}</button><input aria-label="Type to ${c.name}" maxlength="200" placeholder="or type"><button class="btn small">Send</button></form></section>`;
  const f = fig($(".fig", view), { colours: hues(g), layers: 4 }); f.still("face-calm"); voice.onlevel = (l) => f.talk(l);
  const mic = $("#mic", view), heard = $("#heard", view), said = $("#said", view); let signal = null, busy = false;
  const ask = async (o) => {
    busy = true; heard.textContent = o.text ? `You: ${o.text}` : ""; said.textContent = "…";
    try { const r = await talk({ ...o, past: store.excuses.slice(-4).map((x) => x.text) }); if (!view.contains(mic)) return;
      if (!r.heard) { said.textContent = "I heard nothing. Come closer and try again."; return; }
      heard.textContent = `You: ${r.heard}`; said.textContent = r.say; f.mood = r.kind === "pain" ? "care" : ["tired", "busy", "bored", "later", "quit"].includes(r.kind) ? "smirk" : "calm"; f.talk(0);
      if (["tired", "busy", "bored", "later"].includes(r.kind)) store.addExcuse({ at: Date.now(), text: r.heard, kind: r.kind, move: "", won: null }); say(r.say, { now: true });
    } catch (e) { said.textContent = e.message; } finally { busy = false; } };
  mic.onclick = async () => { if (busy) return; wake(); if (signal) { signal.stop?.(); return; } hush(); signal = {}; mic.classList.add("on"); said.textContent = "Listening…"; heard.textContent = ""; f.mood = "calm"; f.talk(0);
    try { const a = await record({ signal, longest: 14000, onlevel: (v) => mic.style.setProperty("--v", v) }); signal = null; mic.classList.remove("on"); closeMic(); if (a) await ask({ audio: a }); else said.textContent = "I heard nothing. Come closer and try again."; }
    catch { signal = null; mic.classList.remove("on"); said.textContent = "The microphone is blocked. You can type instead."; } };
  $("form", view).onsubmit = (e) => { e.preventDefault(); const i = $("input", view), t = i.value.trim(); if (!t || busy) return; wake(); hush(); i.value = ""; ask({ text: t }); };
  return tidyUp([f]);
}

export function done(view, go, x) {
  if (!x) { location.hash = "#/today"; return () => {}; }
  const reps = x.moves.reduce((s, m) => s + (MOVE[m.id].unit === "reps" ? m.total : 0), 0), hold = x.moves.reduce((s, m) => s + (MOVE[m.id].unit === "seconds" ? m.total : 0), 0), g = x.finished ? ground() : "teal", n = streak(store.me, store.log, day());
  document.body.className = g; const key = x.hurt ? null : x.finished ? "win" : "short", big = reps || hold;
  view.innerHTML = `<section class="page done ${g}" style="display:grid;gap:30px;align-content:center"><div class="today" style="min-height:0"><div class="top" style="grid-row:auto;min-height:0"><div><h1 class="giant" id="big">${big}</h1><p class="mid">${reps ? plural(reps, "rep") : "seconds held"}. ${x.hurt ? "Rest now." : x.finished ? "All of it." : "It counts."}</p></div><canvas class="fig" aria-hidden="true"></canvas></div>
    <div><p class="bubble" id="bubble" ${key ? "" : "hidden"}></p><ul class="planlist" style="margin:20px 0">${x.moves.map((m) => `<li><canvas data-m="${m.id}" aria-hidden="true"></canvas><b>${MOVE[m.id].name}</b><small>${m.done >= m.target ? "Target reached" : `Target was ${m.target} a set`}</small><span class="n">${m.total}<i style="margin:0 0 0 .1em">${unit(m.id)}</i></span></li>`).join("")}</ul>
    <div style="display:flex;gap:22px;flex-wrap:wrap;align-items:center"><a class="btn" href="${x.only ? `#/moves/${x.only}` : "#/today"}">${x.only ? "Back" : "See you next time"}</a><button class="link" id="card">Save as a picture</button></div>${n > 1 && !x.only ? `<p class="mid" style="margin-top:28px">${plural(n, "day")} in a row</p>` : ""}</div></div></section>`;
  $("#big", view).style.textShadow = Array.from({ length: Math.min(14, big) }, (_, i) => `${-(i + 1) * 0.016}em ${-(i + 1) * 0.016}em 0 ${hues(g)[i % 6]}`).join(",");
  const mood = x.hurt ? "care" : x.finished ? "laugh" : "proud", f = fig($(".fig", view), { colours: hues(g), layers: 6, spread: 0.04 }); f.mood = mood; f.still("face-" + mood); voice.onlevel = (l) => f.talk(l);
  const small = $$("[data-m]", view).map((c) => { const s = fig(c, { layers: 2, colours: hues(g), anchor: "middle" }); s.at(c.dataset.m, 1); return s; });
  if (key) { text(key).then((t) => { const b = $("#bubble", view); if (b) b.textContent = t; }); line(key); }
  $("#card", view).onclick = async () => {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const t = c.getContext("2d"), css = getComputedStyle(document.body); t.fillStyle = css.getPropertyValue("--bg"); t.fillRect(0, 0, 1080, 1350);
    t.font = "800 520px Anek"; t.letterSpacing = "-26px"; for (let i = 8; i >= 0; i--) { t.fillStyle = i ? hues(g)[(i - 1) % 6] : "#0C0A10"; t.fillText(big, 130 - i * 9, 560 - i * 9); }
    t.letterSpacing = "-2px"; t.font = "800 76px Anek"; t.fillText(reps ? "reps. No excuses." : "seconds. No excuses.", 78, 680); t.font = "600 42px Anek"; t.fillText(`Ek Aur! with Coach ${COACH[who()].name}`, 80, 1270);
    const src = f.canvas; t.drawImage(src, 1080 - (640 * src.width) / src.height - 10, 710, (640 * src.width) / src.height, 640);
    c.toBlob(async (b) => { const file = new File([b], "ek-aur.png", { type: "image/png" }); const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: "ek-aur.png" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); });
  };
  return tidyUp([f, ...small]);
}

export function you(view, go) {
  const me = store.me, now = day(), t = totals(store.log), n = streak(me, store.log, now), wk = lastDays(store.log, now), top = Math.max(1, ...wk.map((d) => d.reps)), ex = store.excuses, won = ex.filter((x) => x.won).length, judged = ex.filter((x) => x.won !== null).length;
  document.body.className = "teal"; const say2 = { tired: "Tired", busy: "Busy", bored: "Bored", later: "Later", quit: "Wanted to stop", pain: "Pain", other: "Something else" };
  const best = Object.entries(t.best).filter(([, v]) => v > 0);
  view.innerHTML = `<section class="page teal"><h1 class="big stack">${n ? `${plural(n, "day")} strong.` : "Day one is waiting."}</h1>
    <div class="facts" style="margin-top:36px"><div><b>${t.reps}</b><span>reps so far</span></div><div><b>${t.days}</b><span>${t.days === 1 ? "workout" : "workouts"}</span></div><div><b>${ex.length}</b><span>${ex.length === 1 ? "excuse" : "excuses"}${judged ? `, ${won} beaten` : ""}</span></div></div>
    <div class="sect"><h2 class="mid">Reps, last 7 days</h2><ol class="chart" aria-label="Reps each day, last 7 days">${wk.map((d) => `<li>${d.reps || ""}<span style="height:${d.reps ? Math.max(6, (d.reps / top) * 78) : 0}%"></span></li>`).join("")}</ol><ol class="axis" aria-hidden="true">${wk.map((d) => `<li>${d.name}</li>`).join("")}</ol></div>
    ${best.length ? `<div class="sect"><h2 class="mid">Best in one set</h2><div class="facts" style="margin-top:22px">${best.map(([id, v]) => `<div><b style="font-size:clamp(44px,5vw,72px)">${v}</b><span>${MOVE[id].say}${unit(id) ? ", seconds" : ""}</span></div>`).join("")}</div></div>` : ""}
    <div class="sect"><h2 class="mid">The excuse diary</h2>${ex.length ? `<ul class="diary" style="margin-top:16px">${ex.slice(-8).reverse().map((x) => `<li><q>${esc(x.text)}</q><span>${say2[x.kind] || "Said"}${x.move ? `, during ${MOVE[x.move]?.say}` : ""}. ${x.won === null ? new Date(x.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : x.won ? "Did it anyway." : "The excuse won."}</span></li>`).join("")}</ul>` : `<p class="lede" style="margin-top:12px">Empty. Either you're a saint or you haven't started.</p>`}</div>
    <div class="sect set"><h2 class="mid" style="margin-bottom:18px">Settings</h2>
      <div class="row"><b>Coach</b><div class="chips" role="radiogroup" aria-label="Coach">${Object.entries(COACH).map(([id, c]) => `<button class="chip" role="radio" data-k="coach" data-v="${id}" aria-checked="${me.coach === id}">${c.name}</button>`).join("")}</div></div>
      <div class="row"><b>Language</b><div class="chips" role="radiogroup" aria-label="Language">${Object.entries(LANGS).map(([id, [own]]) => `<button class="chip" role="radio" data-k="lang" data-v="${id}" aria-checked="${me.lang === id}" lang="${id}">${own}</button>`).join("")}</div></div>
      <div class="row"><b>My plan</b><div style="display:flex;gap:24px;flex-wrap:wrap"><button class="link" id="redo">Change my goal, level, days or sore spots</button></div></div>
      <div class="row"><label for="key">Your own Sarvam key, if this site runs out of credits</label><input class="key mono" id="key" type="password" autocomplete="off" spellcheck="false" placeholder="Kept in this browser only" value="${esc(store.key)}"><p style="font-size:16px">It is sent with your requests and never saved on the server.</p></div>
      <div class="row"><b>My data</b><div style="display:flex;gap:24px;flex-wrap:wrap"><button class="link" id="save">Download it</button><button class="link" id="wipe">Delete everything</button></div></div></div></section>`;
  $$("[data-k]", view).forEach((b) => (b.onclick = () => { wake(); store.setMe({ [b.dataset.k]: b.dataset.v }); $$(`[data-k=${b.dataset.k}]`, view).forEach((x) => x.setAttribute("aria-checked", x === b)); line("hello", { now: true }); }));
  $("#key", view).onchange = (e) => { const k = e.target.value.trim(); if (k && !/^[\w-]{16,120}$/.test(k)) { toast("That key doesn't look right."); return; } store.setKey(k); toast(k ? "Key saved in this browser." : "Key removed."); };
  $("#redo", view).onclick = () => go("/start");
  $("#save", view).onclick = () => { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([store.export()], { type: "application/json" })), download: "ek-aur.json" }); a.click(); };
  const w = $("#wipe", view); w.onclick = () => { if (w.dataset.sure) { store.wipe(); go("/"); } else { w.dataset.sure = 1; w.textContent = "Tap again to delete it all"; } };
  return tidyUp([]);
}
