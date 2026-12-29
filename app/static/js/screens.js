import { $, $$, esc, fig, hues, who, ground, COACH, LANGS, MIC, toast, plural } from "./ui.js";
import { store } from "./store.js";
import { MOVE, PARTS, JOINTS, PROGRAMS, QUICK, plan, streak, totals, week, day, back, next, between, stand_in, resting, badges, burned, spent, calendar, STYLES, LEVELS, KIDS, PLAY, play, session, minutes, gentle } from "./plan.js";
import { LYING, count } from "./figure.js";
import { STEPS, WRONG, PICTURED, facing, FIXED } from "./guide.js";
import { state } from "./workout.js";
import { converse, request } from "./trainer.js";
import { dashboard } from "./dash.js";
import { say, line, wake, hush, voice, record, closeMic, text } from "./sound.js";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const unit = (id) => (MOVE[id].unit === "seconds" ? "sec" : "");
const tidyUp = (figs) => () => { voice.onlevel = null; hush(); closeMic(); figs.forEach((f) => f.stop()); };
const small = (view, g, sel = "[data-m]") => $$(sel, view).map((c) => { const s = fig(c, { layers: 2, colours: hues(g), spread: 0.05, anchor: "middle" }); s.best(c.dataset.m); return s; });
const glasses = (n) => `<div class="water"><div class="cups" role="group" aria-label="Glasses of water">${Array.from({ length: 8 }, (_, i) => `<button type="button" aria-label="${plural(i + 1, "glass", "glasses")}" aria-pressed="${i < n}" data-w="${i + 1}"></button>`).join("")}</div><b>${n}<small> of 8</small></b></div>`;
const wireWater = (view, again) => $$("[data-w]", view).forEach((b) => (b.onclick = () => { const d = day(), n = +b.dataset.w, was = store.water(d); wake(); store.setWater(d, n === was ? n - 1 : n); if (store.water(d) > was) line("water", { now: true }); again(); }));

export function today(view, go) {
  let figs = [], greeted = false;
  const draw = () => {
    figs.forEach((f) => f.stop()); figs = [];
    const me = store.me, now = day(), st = state(now), here = store.log.filter((x) => x.day === now && !x.extra), did = here.length > 0, hurt = store.log.some((x) => x.day === now && x.pain?.length) || (did && store.pains.some((x) => !x.gone && x.last === now)), whole = here.some((x) => x.finished), p = did ? next(me, store.log, now, st) : plan(me, store.log, now, st), g = ground(), n = streak(me, store.log, now), wd = DAYS[new Date().getDay()];
    const ask = store.pains.filter((x) => !x.gone && x.last < now && between(x.last, now) <= 14)[0]; // still sore from another day?
    document.body.className = g;
    const key = did ? (whole && !hurt ? "win" : "short") : p.comeback ? "comeback" : p.restDay && store.log.length ? "rest" : st.mood ? { tired: "tiredday", great: "greatday", okay: "hello" }[st.mood] : "howday";
    const row = (m) => `<li><canvas data-m="${m.id}" aria-hidden="true"></canvas><b><a href="#/moves/${m.id}">${MOVE[m.id].name}</a></b><small>${esc(m.why)}</small><span class="n"><i>${m.sets} ×</i>${m.target}<i style="margin:0 0 0 .1em">${unit(m.id)}</i></span>${did ? "" : `<button type="button" class="swap" data-swap="${m.id}">Swap</button>`}</li>`;
    const ends = (t, l) => (l.length ? `<li class="ends"><b>${t}</b><small>${l.map((m) => MOVE[m.id].name).join(", ")}</small></li>` : "");
    view.innerHTML = `<section class="page today ${g}"><div class="top"><div><h1 class="big stack">${hurt ? "Rest now." : did ? "Done." : p.restDay ? "Rest." : wd + "."}</h1><p class="bubble right" id="bubble"></p></div><canvas class="fig" aria-hidden="true"></canvas></div>
      <div class="rest2">
      ${ask ? `<div class="askbox"><h2 class="mid">How's the ${JOINTS[ask.place]?.toLowerCase() || "pain"} today?</h2><div class="chips"><button class="chip" data-pain="gone">All fine</button><button class="chip" data-pain="still">Still there</button></div></div>` : did ? "" : `<div class="askbox"><h2 class="mid">How's the body today?</h2><div class="chips" role="radiogroup" aria-label="How you feel">${[["great", "Great"], ["okay", "Okay"], ["tired", "Tired"]].map(([v, t]) => `<button class="chip" role="radio" aria-checked="${st.mood === v}" data-mood="${v}">${t}</button>`).join("")}<a class="chip" href="#/pain">Something hurts</a></div></div>`}
      <div><h2 class="mid">${did ? `Next: ${DAYS[new Date(p.day + "T12:00").getDay()]}` : `${esc(me.name || "You")}, ${p.minutes} minutes`}</h2>${p.program ? `<p class="lede">${p.program.name}, session ${Math.min(12, p.program.done + 1)} of 12</p>` : ""}<ul class="planlist" style="margin-top:14px">${ends("Warm up", p.warm)}${p.moves.map(row).join("")}${ends("Cool down", p.cool)}</ul></div>
      ${hurt ? "" : `<div><a class="btn wide" href="#/go" id="start">${did ? "Go again" : p.restDay ? "Train anyway" : "Start"}</a></div>`}</div>
      <div class="rest"><div class="half"><div><h2 class="mid" style="margin-bottom:16px">Water</h2>${glasses(store.water(now))}</div><div><h2 class="mid" style="margin-bottom:16px">${n ? `${plural(n, "day")} in a row` : "Your week"}</h2><ul class="week">${week(me, store.log, now).map((d, i) => `<li class="${d.done ? "done" : ""} ${d.planned ? "planned" : ""} ${d.today ? "now" : ""}"><span></span>${"MTWTFSS"[i]}<i class="sr">${d.done ? "done" : d.planned ? "planned" : "rest day"}</i></li>`).join("")}</ul></div></div></div></section>`;
    const f = fig($(".fig", view), { colours: hues(g), layers: Math.min(6, 2 + n) }); f.mood = hurt ? "care" : did ? "proud" : st.mood === "tired" ? "care" : st.mood === "great" ? "laugh" : "calm"; f.still("face-" + f.mood); voice.onlevel = (l) => f.talk(l);
    figs = [f, ...small(view, g)];
    text(key).then((t) => { const b = $("#bubble", view); if (b) b.textContent = t; });
    const s = $("#start", view); if (s) s.onclick = () => wake();
    $(".top", view).onclick = () => { wake(); line(key, { now: true }); };
    $$("[data-mood]", view).forEach((b) => (b.onclick = () => { wake(); const m = b.dataset.mood; store.setMood(now, st.mood === m ? "" : m); if (store.mood(now) && m !== "okay") line(m + "day", { now: true }); draw(); }));
    $$("[data-pain]", view).forEach((b) => (b.onclick = () => { wake(); const gone = b.dataset.pain === "gone"; store.setPain(ask.place, now, gone); line(gone ? "paingone" : "painstill", { now: true }); toast(gone ? `${JOINTS[ask.place]} moves come back into your plan.` : `The ${JOINTS[ask.place]?.toLowerCase()} stays out of the plan. I'll ask again tomorrow.${between(ask.first || ask.last, now) >= 6 ? " It has been a while. Please see a doctor." : ""}`); draw(); }));
    $$("[data-swap]", view).forEach((b) => (b.onclick = () => {
      const id = b.dataset.swap, rest = resting(me, store.log, now, store.pains), sw = store.swaps(now), from = Object.keys(sw).find((k) => sw[k] === id) || id, tried = [...Object.keys(sw), ...Object.values(sw), ...p.all.map((m) => m.id)];
      const ok = (x) => !MOVE[x].joints.some((j) => rest.has(j)) && !(me.quiet && MOVE[x].jump), to = stand_in(id, ok, tried) || stand_in(id, ok, p.all.map((m) => m.id)); if (!to) { toast("Nothing left to swap it with today."); return; }
      store.setSwap(now, from, to); toast(`${MOVE[id].name} is out, ${MOVE[to].name} is in.`); draw();
    }));
    wireWater(view, draw);
    if (greeted) $(".top", view).classList.add("quiet"); greeted = true;
  };
  draw(); return () => tidyUp(figs)();
}

const GROUNDS = ["marigold", "pink", "teal", "dark"], LIST = Object.keys(MOVE).filter((id) => MOVE[id].part !== "kids");
export function moves(view, go) {
  document.body.className = "cream"; const me = store.me; let part = "all", figs = [], eye = null, making = null;
  view.innerHTML = `<section class="page cream train"><h1 class="big stack">Pick a fight.</h1>
    <div class="styles">${Object.entries(STYLES).map(([id, s], i) => `<a class="${GROUNDS[i % 4]}" href="#/style/${id}"><b>${s.name}</b><small>${s.about}</small><canvas data-m="${s.face}" data-g="${GROUNDS[i % 4]}" data-who="${i % 2 ? "tara" : "arjun"}"></canvas></a>`).join("")}<a class="sky" href="#/kids"><b>Kids mode</b><small>Hop like a frog. Mini goes first.</small><canvas data-m="star" data-g="sky" data-who="mini"></canvas></a></div>
    <div class="sect"><h2 class="mid">Got a few minutes?</h2><div class="quick">${Object.entries(QUICK).map(([id, q], i) => `<a class="${GROUNDS[i % 4]}" href="#/go/q-${id}"><b>${q.name}</b><small>${q.mins} minutes, ${q.moves.length} moves</small></a>`).join("")}${store.mine.map((q, i) => `<div class="own"><a class="cream line" href="#/go/c-${i}"><b>${esc(q.name)}</b><small>${plural(q.moves.length, "move")}, made by you</small></a><button class="link" data-drop="${i}">Delete</button></div>`).join("")}</div></div>
    <div class="sect"><h2 class="mid">Four weeks, twelve sessions</h2><div class="progs">${Object.entries(PROGRAMS).map(([id, q], i) => `<article class="${GROUNDS[(i + 1) % 4]}"><div><b>${q.name}</b><small>${q.about}</small>${me.program?.id === id ? `<p class="on">You're on it. ${plan(me, store.log, day(), state()).program.done} of 12 done.</p><button class="link" data-leave>Leave it</button>` : `<button class="btn small" data-join="${id}">Join</button>`}</div><canvas data-m="${q.days[0][0]}" data-who="${q.who}" data-g="${GROUNDS[(i + 1) % 4]}"></canvas></article>`).join("")}</div></div>
    <div class="sect"><h2 class="mid" id="lib">All ${LIST.length} moves</h2><p class="lede" style="margin:10px 0 18px">No equipment. Open one to see it done right, then try five.</p><div class="chips" role="radiogroup" aria-label="Show">${[["all", "All"], ...Object.entries(PARTS), ["calm", "No jumping"], ["stand", "Standing"]].map(([v, t]) => `<button class="chip" role="radio" aria-checked="${v === "all"}" data-part="${v}">${t}</button>`).join("")}</div><div class="moves"></div></div>
    <div class="maker" id="maker"><button class="btn" id="make">Make my own</button></div></section>`;
  const grid = $(".moves", view), film = (c, i) => { const f = fig(c, { who: c.dataset.who || (i % 2 ? "tara" : "arjun"), colours: hues(c.dataset.g), layers: 3, spread: 0.045 }); f.best(c.dataset.m); return f; };
  const tops = $$(".progs canvas, .styles canvas", view).map(film);
  const list = () => {
    eye?.disconnect(); figs.forEach((f) => f.stop());
    const ids = LIST.filter((id) => part === "all" || MOVE[id].part === part || (part === "calm" && !MOVE[id].jump) || (part === "stand" && !MOVE[id].floor));
    grid.innerHTML = ids.map((id, i) => `<a class="${GROUNDS[i % 4]}" href="#/moves/${id}" ${making ? `role="button" aria-pressed="${making.includes(id)}"` : ""} data-id="${id}"><b>${MOVE[id].name}</b><small>${MOVE[id].works}</small><canvas data-m="${id}" data-g="${GROUNDS[i % 4]}"></canvas>${making ? `<i class="pickno">${making.includes(id) ? making.indexOf(id) + 1 : "+"}</i>` : ""}</a>`).join("");
    const cs = $$("canvas", grid); figs = cs.map(film);
    const hover = matchMedia("(hover:hover)").matches; // films play under the mouse, or when a card reaches the middle of a phone's screen
    if (hover) cs.forEach((c, i) => { const a = c.closest("a"); a.onmouseenter = a.onfocus = () => figs[i].loop(c.dataset.m); a.onmouseleave = a.onblur = () => figs[i].best(c.dataset.m); });
    else { eye = new IntersectionObserver((es) => es.forEach((e) => { const f = figs[cs.indexOf(e.target)]; if (e.isIntersecting) f.loop(e.target.dataset.m); else f.best(e.target.dataset.m); }), { rootMargin: "-35% 0px -35% 0px" }); cs.forEach((c) => eye.observe(c)); }
    if (making) $$("a", grid).forEach((a) => (a.onclick = (e) => { e.preventDefault(); const id = a.dataset.id; making = making.includes(id) ? making.filter((x) => x !== id) : making.length < 8 ? [...making, id] : making; $$("a", grid).forEach((b) => { const n = making.indexOf(b.dataset.id); b.setAttribute("aria-pressed", n >= 0); $(".pickno", b).textContent = n >= 0 ? n + 1 : "+"; }); bar(); }));
  };
  const bar = () => {
    const m = $("#maker", view); m.classList.toggle("on", !!making);
    m.innerHTML = making ? `<form><small>Tap up to eight moves, in the order you want them.</small><input class="field less" maxlength="24" placeholder="Name it" aria-label="Name of your workout"><button class="btn small" ${making.length < 2 ? "disabled" : ""}>Save ${making.length || ""}</button><button type="button" class="link" id="stop">Cancel</button></form>` : '<button class="btn" id="make">Make my own</button>';
    if (!making) { $("#make", m).onclick = () => { making = []; bar(); list(); $("#lib", view).scrollIntoView({ block: "start" }); }; return; }
    $("#stop", m).onclick = () => { making = null; bar(); list(); };
    $("form", m).onsubmit = (e) => { e.preventDefault(); if (making.length < 2) return; store.setMine([...store.mine, { name: $("input", m).value.trim() || "My workout", moves: making }]); toast("Saved. It's at the top of this page."); go("/moves"); };
  };
  $$("[data-part]", view).forEach((b) => (b.onclick = () => { part = b.dataset.part; $$("[data-part]", view).forEach((x) => x.setAttribute("aria-checked", x === b)); list(); }));
  $$("[data-join]", view).forEach((b) => (b.onclick = () => { store.setMe({ program: { id: b.dataset.join, from: day() } }); toast(`You're in. ${PROGRAMS[b.dataset.join].name} starts with today's plan.`); go("/today"); }));
  $$("[data-leave]", view).forEach((b) => (b.onclick = () => { store.setMe({ program: null }); toast("Back to your usual plan."); go("/moves"); }));
  $$("[data-drop]", view).forEach((b) => (b.onclick = () => { store.setMine(store.mine.filter((_, i) => i !== +b.dataset.drop)); go("/moves"); }));
  bar(); list();
  return () => { eye?.disconnect(); [...figs, ...tops].forEach((f) => f.stop()); };
}

// One style, from the first day to the hard end. The person's own level is marked, every level is open.
export function style(view, id) {
  const s = STYLES[id]; if (!s) { location.hash = "#/moves"; return () => {}; }
  const g = ground(), mine = Math.min(3, Math.max(1, store.me.level || 1)) - 1; document.body.className = "cream";
  view.innerHTML = `<section class="page cream train style"><a href="#/moves" class="link">All styles</a><div class="top"><div><h1 class="big stack">${s.name}.</h1><p class="lede">${s.about}</p></div><canvas class="lead" data-m="${s.face}"></canvas></div>
    <div class="ladder">${s.levels.map((r, n) => { const list = session(r.moves, store.me, store.log, day(), state(), n, r.sets, s.calm); return `<article class="${["teal", "marigold", "dark"][n]}"><header><small>${LEVELS[n]}${n === mine ? ", your level" : ""}</small><h2 class="mid">${r.name}</h2><p>${r.about}. About ${minutes(list)} minutes.</p></header><ul>${list.map((m) => `<li><canvas data-m="${m.id}" data-g="${["teal", "marigold", "dark"][n]}"></canvas><b><a href="#/moves/${m.id}">${MOVE[m.id].name}</a></b><span>${m.sets > 1 ? `${m.sets} × ` : ""}${m.target}${unit(m.id) ? " sec" : ""}</span></li>`).join("")}</ul><a class="btn" href="#/go/s-${id}-${n}">Start</a></article>`; }).join("")}</div>
    ${s.name === "Gentle" || s.name === "Pilates" || s.name === "Yoga" ? '<p class="lede" style="margin-top:34px">Pregnant, recovering, or living with a heart, bone or balance problem? Show this list to your doctor first.</p>' : ""}</section>`;
  const lead = fig($(".lead", view), { colours: hues(g), layers: 4 }); lead.loop(s.face);
  const small = $$(".ladder canvas", view).map((c, i) => { const f = fig(c, { who: i % 2 ? "tara" : "arjun", layers: 2, spread: 0.05, colours: hues(c.dataset.g), anchor: "middle" }); f.best(c.dataset.m); return f; });
  $$(".ladder .btn", view).forEach((b) => (b.onclick = () => wake()));
  return tidyUp([lead, ...small]);
}

// Kids mode: animal moves, stars, and nothing about bodies, food or weight.
export function kids(view) {
  document.body.className = "sky"; const n = store.stars, G = ["marigold", "pink", "cream"];
  view.innerHTML = `<section class="page sky kids"><a href="#/moves" class="link">Back to grown-ups</a><div class="top"><div><h1 class="big stack">Hop like a frog.</h1><p class="lede">I'm Mini. I do it first, then you. Nobody loses.</p>${n ? `<p class="stars" aria-label="${plural(n, "star")}">${"★".repeat(Math.min(n, 12))}<b>${n}</b></p>` : ""}</div><canvas class="lead"></canvas></div>
    <div class="games">${PLAY.map((p, i) => `<a class="${G[i]}" href="#/go/play-${i}"><b>${p.name}</b><small>${p.about}. About ${minutes(play(p.moves, i, p.sets))} minutes.</small><span>${p.moves.map((id) => KIDS[id][0]).join(", ")}</span></a>`).join("")}</div>
    <h2 class="mid" style="margin-top:52px">Pick an animal</h2><div class="zoo">${Object.entries(KIDS).map(([id, [t]], i) => `<a class="${["pink", "marigold", "cream", "teal"][i % 4]}" href="#/go/k-${id}"><canvas data-m="${id}" data-g="${["pink", "marigold", "cream", "teal"][i % 4]}"></canvas><b>${t}</b></a>`).join("")}</div>
    <p class="lede adults">For grown-ups: stay close, clear some space, and stop if anything hurts. Kids mode has no scores for form, no calories and no weight. The microphone stays off, and the camera picture never leaves the phone.</p></section>`;
  const lead = fig($(".lead", view), { who: "mini", layers: 5, colours: hues("sky") }); lead.loop("star");
  const zoo = $$(".zoo canvas", view).map((c) => { const f = fig(c, { who: "mini", layers: 3, spread: 0.045, colours: hues(c.dataset.g) }); f.best(c.dataset.m); const a = c.closest("a"); a.onmouseenter = a.onfocus = () => f.loop(c.dataset.m); a.onmouseleave = a.onblur = () => f.best(c.dataset.m); return f; });
  $$(".games a, .zoo a", view).forEach((a) => a.addEventListener("click", () => wake()));
  return tidyUp([lead, ...zoo]);
}
function played(view, x) {
  document.body.className = "sky";
  view.innerHTML = `<section class="page sky kids won"><div class="top"><div><h1 class="big stack">${x.finished ? "You did it!" : "Nice playing!"}</h1><p class="stars big" aria-label="${plural(x.stars, "star")}">${"★".repeat(x.stars)}</p><p class="bubble right" id="bubble"></p><div style="display:flex;gap:22px;flex-wrap:wrap;margin-top:28px;align-items:center"><a class="btn" href="#/kids">Play again</a><a class="link" href="#/moves">Done for today</a></div></div><canvas class="lead"></canvas></div></section>`;
  const f = fig($(".lead", view), { who: "mini", layers: 6, colours: hues("sky") }); f.best("star"); f.bump(); text("kid_win").then((t) => { const b = $("#bubble", view); if (b) b.textContent = t; }); line("kid_win");
  return tidyUp([f]);
}

export function move(view, id) {
  if (!MOVE[id] || MOVE[id].part === "kids") { location.hash = "#/moves"; return () => {}; }
  const m = MOVE[id], g = ground(), bad = WRONG[id], pic = PICTURED.has(id), best = totals(store.log).best[id]; document.body.className = g;
  view.innerHTML = `<section class="page how ${g}"><div class="side"><canvas class="film" aria-label="${COACH[who()].name} doing a ${m.name.toLowerCase()}" role="img"></canvas><div class="speed" role="radiogroup" aria-label="Speed"><button class="chip" role="radio" aria-checked="true" data-v="1">Normal</button><button class="chip" role="radio" aria-checked="false" data-v="2.4">Slow</button></div></div>
    <div style="display:grid;gap:22px"><div><a href="#/moves" class="link">All moves</a><h1 class="big stack" style="margin-top:18px">${m.name}</h1><p class="lede" style="margin-top:14px">${m.works}${best ? `. Your best: ${best}${unit(id) ? " seconds" : ""}` : ""}</p></div><ol>${STEPS[id].map((s) => `<li>${s}</li>`).join("")}</ol>
    ${pic ? "" : `<p class="oops"><b>${bad[0]}?</b> ${bad[1]}</p>`}
    ${m.joints.length ? `<p class="lede">Skip it if your ${m.joints.map((j) => JOINTS[j].toLowerCase()).join(" or ")} hurts.</p>` : ""}
    <div style="display:flex;gap:22px;flex-wrap:wrap;align-items:center"><a class="btn" href="#/go/${id}" id="try">Try ${m.unit === "seconds" ? "5 seconds" : "five"}</a><button class="link" id="tell">Tell me how</button></div><p style="font-size:17px">${facing(id, LYING.has(id))}</p></div>
    ${pic ? `<div class="pair"><figure class="teal"><figcaption>Right<span>${id === "squat" ? "Knees follow your toes." : id === "pushup" ? "One straight line." : "Tall, eyes ahead."}</span></figcaption><canvas data-r></canvas></figure><figure class="dark"><figcaption>${bad[0]}<span>${bad[1]}</span></figcaption><canvas data-n="${id}-wrong"></canvas></figure></div>` : ""}</section>`;
  const f = fig($(".film", view), { colours: hues(g), layers: 4 }); f.loop(id); const secs = f.play.seconds;
  const two = $$(".pair canvas", view).map((c, i) => { const s = fig(c, { colours: i ? ["#F2382C", "#F2382C"] : hues("teal"), layers: 2 }); if (i) s.still(c.dataset.n); else s.best(id); return s; });
  $$(".speed .chip", view).forEach((b) => (b.onclick = () => { $$(".speed .chip", view).forEach((x) => x.setAttribute("aria-checked", x === b)); f.loop(id, secs * +b.dataset.v); }));
  $("#tell", view).onclick = () => { wake(); line("how_" + id, { now: true }); }; $("#try", view).onclick = () => wake();
  return tidyUp([f, ...two]);
}

export function chat(view, go) {
  const g = ground(), c = COACH[who()]; document.body.className = g;
  const TRY = ["What should I do today?", "Make today lighter", "I drank two glasses of water", "I ate 2 rotis and dal", "How am I doing?", "My knee hurts"];
  view.innerHTML = `<section class="talkpage ${g}"><canvas class="fig" aria-hidden="true"></canvas><div class="words" aria-live="polite"><p class="heard" id="heard"></p><p class="said" id="said">Ask me, tell me, or complain. I'll sort it out.</p><div class="extra" id="extra"><div class="chips tries">${TRY.map((t) => `<button type="button" class="chip">${t}</button>`).join("")}</div></div></div><form><button type="button" class="mic" id="mic" aria-label="Talk to ${c.name}">${MIC}</button><input aria-label="Type to ${c.name}" maxlength="200" placeholder="or type"><button class="btn small">Send</button></form></section>`;
  const f = fig($(".fig", view), { colours: hues(g), layers: 4 }); f.still("face-calm"); voice.onlevel = (l) => f.talk(l);
  const talk = converse({ mic: $("#mic", view), form: $("form", view), heard: $("#heard", view), said: $("#said", view), extra: $("#extra", view), face: f, go });
  $$(".tries .chip", view).forEach((b) => (b.onclick = () => { wake(); talk.ask({ text: b.textContent }); }));
  return () => { talk.stop(); tidyUp([f])(); };
}

const PLATE = { grain: ["Grain", "roti, rice, idli"], protein: ["Protein", "dal, eggs, paneer, chicken"], veg: ["Vegetables", "any sabzi, salad"], fruit: ["Fruit", "banana, guava, papaya"], dairy: ["Curd or milk", "dahi, chaas, milk"] };
export function food(view, go) {
  let signal = null, busy = false, figs = [];
  const draw = () => {
    figs.forEach((f) => f.stop()); const d = day(), meals = store.food(d), all = meals.flatMap((m) => m.items), protein = all.reduce((s, x) => s + x.protein, 0), kcal = all.reduce((s, x) => s + x.kcal, 0), kg = store.weight.at(-1)?.kg, need = kg ? Math.round(kg * 0.83) : 0, have = new Set(all.map((x) => x.group)), miss = Object.keys(PLATE).filter((k) => !have.has(k)); document.body.className = "teal";
    view.innerHTML = `<section class="page teal foodpage"><div class="top"><div><h1 class="big stack">What did you eat?</h1><p class="lede" style="margin-top:14px">Just say it, in your language. “Two rotis, dal and a banana.”</p></div><canvas class="fig" aria-hidden="true"></canvas></div>
      <div class="eat"><button type="button" class="mic" id="mic" aria-label="Say what you ate">${MIC}</button><form><input class="field less" maxlength="200" placeholder="or type it" aria-label="What you ate"><button class="btn small">Add</button></form></div><p class="lede" id="reply" aria-live="polite"></p>
      ${all.length ? `<div class="facts" style="margin-top:34px"><div><b>${protein}<small>g</small></b><span>protein, roughly${need ? `. Your body wants about ${need}` : ""}</span></div><div><b>${kcal}</b><span>kcal, a rough guess</span></div></div>` : ""}
      <div class="sect"><h2 class="mid">Today's plate</h2><ul class="plate">${Object.entries(PLATE).map(([k, [t, eg]]) => `<li class="${have.has(k) ? "on" : ""}"><b>${t}</b><small>${have.has(k) ? "Got it" : eg}</small></li>`).join("")}</ul>${all.length && miss.length ? `<p class="lede" style="margin-top:16px">${miss.length === 1 ? "Only" : "Still"} missing: ${miss.map((k) => PLATE[k][0].toLowerCase()).join(", ")}.</p>` : all.length ? '<p class="lede" style="margin-top:16px">A full plate. Well done.</p>' : ""}</div>
      ${meals.length ? `<div class="sect"><h2 class="mid">Eaten today</h2><ul class="diary" style="margin-top:16px">${meals.map((m) => `<li><q>${esc(m.text)}</q><span>${m.items.map((x) => `${esc(x.amount)} ${esc(x.name)}`.trim()).join(", ")}. About ${m.items.reduce((s, x) => s + x.protein, 0)} g protein. <button class="link inline" data-drop="${m.at}">Remove</button></span></li>`).join("")}</ul></div>` : ""}
      <div class="sect"><h2 class="mid" style="margin-bottom:18px">Water</h2>${glasses(store.water(d))}</div>
      <p style="margin-top:40px;font-size:17px;max-width:36em">These numbers are estimates from what you say, not measurements. Diabetes, pregnancy, an eating disorder or any treatment: follow your doctor, not me.</p></section>`;
    const f = fig($(".fig", view), { colours: hues("teal"), layers: 3 }); f.mood = all.length ? "proud" : "calm"; f.still("face-" + f.mood); voice.onlevel = (l) => f.talk(l); figs = [f];
    const mic = $("#mic", view), reply = $("#reply", view);
    const add = async (o) => {
      busy = true; reply.textContent = "Let me see…";
      try { const r = await request(o); if (!view.contains(reply)) return; const at = Date.now();
        if (r.do === "pain") { go("/pain/" + (r.red ? "red" : JOINTS[r.place] ? r.place : "")); return; }
        if (r.do === "water") store.setWater(d, store.water(d) + (r.glasses || 1)); else if (r.food?.length) store.addFood({ at, day: d, text: r.heard, items: r.food });
        const words = r.heard ? r.say : "I heard nothing. Come closer and try again."; if (r.food?.length || r.do === "water") draw(); $("#reply", view).textContent = r.heard && !r.food?.length && r.do !== "water" ? `${words} (I heard: ${r.heard})` : words; say(r.say, { now: true });
      } catch (e) { reply.textContent = e.message; } finally { busy = false; }
    };
    mic.onclick = async () => { if (busy) return; wake(); if (signal) { signal.stop?.(); return; } hush(); signal = {}; mic.classList.add("on"); reply.textContent = "Listening…"; try { const a = await record({ signal, longest: 14000, onlevel: (v) => mic.style.setProperty("--v", v) }); signal = null; mic.classList.remove("on"); closeMic(); if (a) await add({ audio: a }); else reply.textContent = "I heard nothing. Come closer and try again."; } catch { signal = null; mic.classList.remove("on"); reply.textContent = "The microphone is blocked. You can type instead."; } };
    $("form", view).onsubmit = (e) => { e.preventDefault(); const t = $("form input", view).value.trim(); if (t && !busy) { wake(); hush(); add({ text: t }); } };
    $$("[data-drop]", view).forEach((b) => (b.onclick = () => { store.dropFood(+b.dataset.drop); draw(); })); wireWater(view, draw);
  };
  draw(); return () => { signal?.cancel?.(); tidyUp(figs)(); };
}

// A reminder for the person's own calendar, to look at a sore place again.
function checkIn(name, when) {
  const at = new Date(); if (when === "tomorrow") { at.setDate(at.getDate() + 1); at.setHours(8, 0, 0, 0); } else if (at.getHours() >= 20) at.setHours(at.getHours() + 1); else at.setHours(20, 0, 0, 0);
  const f = (d) => `${day(d).replaceAll("-", "")}T${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}00`, end = new Date(+at + 6e5);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ek Aur//EN", "BEGIN:VEVENT", `UID:pain-${Date.now()}@ek-aur`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(at)}`, `DTEND:${f(end)}`, `SUMMARY:How is your ${name}? Tell your coach`, `DESCRIPTION:Open ${location.origin}/#/today. If it is worse, see a doctor or a physio.`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Ek Aur!", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([ics], { type: "text/calendar" })), download: "ek-aur-check-in.ics" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}

// Something hurts. Comfort first, then questions, then gentler moves, then help. Changing the plan comes last.
// beside: shown next to the camera, straight after a set was stopped. The person and the coach stay face to face.
export function pain(view, place, go, beside = false) {
  const red = place === "red", g = red ? "dark" : "teal", now = day(); if (!beside) document.body.className = g; let f, then = null;
  const show = (html, mood = "care") => { f?.stop(); view.innerHTML = `<section class="page ${g} hurt"><div class="top"><div>${html}</div><canvas class="fig" aria-hidden="true"></canvas></div></section>`; f = fig($(".fig", view), { colours: hues(g), layers: 3 }); f.mood = mood; f.still("face-" + mood); voice.onlevel = (l) => f.talk(l); if (beside) view.scrollTop = 0; else scrollTo(0, 0); };
  const row = (h) => `<div style="display:flex;gap:22px;flex-wrap:wrap;margin-top:30px;align-items:center">${h}</div>`, other = `<p class="lede" style="margin-top:28px">Chest, dizzy, or hard to breathe? <a href="#/pain/red">That's different. Tap here.</a></p>`;
  const DOCTOR = `<p class="oops" style="margin-top:26px"><b>See a doctor</b> if it is swollen, numb, came from a fall, won't take your weight, or is no better in a week.</p>`;
  if (red) {
    show(`<h1 class="big">Stop. Sit down.</h1><p class="lede" style="margin-top:20px">Chest pain, fainting, dizziness that won't pass or trouble breathing need a doctor now, not a coach. Tell someone near you.</p>${row(`<a class="btn" href="tel:112">Call 112</a><a class="link" href="#/today">It has passed</a>`)}`); line("red", { now: true });
  } else if (!JOINTS[place]) {
    show(`<h1 class="big stack">Oh no. Where does it hurt?</h1><div class="chips" style="margin-top:30px">${Object.entries(JOINTS).map(([v, t]) => `<a class="chip" href="#/pain/${v}">${t}</a>`).join("")}</div><div class="oops" style="margin-top:32px"><b>Just stiff?</b> A dull ache on both sides, a day or two after training, is normal. It passes in two or three days. Walk, drink water, sleep, and train lighter. <button class="link inline" id="sore">Make today lighter</button></div>${other}`); line("painask");
    $("#sore", view).onclick = () => { store.setMood(now, "tired"); line("tiredday", { now: true }); go("/today"); };
    if (beside) { $$(".chips a", view).forEach((a) => (a.onclick = (e) => { e.preventDefault(); f.stop(); then = pain(view, a.hash.split("/").pop(), go, true); })); return () => { tidyUp([f])(); then?.(); }; }
  } else {
    const name = JOINTS[place].toLowerCase(), out = Object.keys(MOVE).filter((id) => MOVE[id].joints.includes(place)), fine = Object.keys(MOVE).filter((id) => !MOVE[id].joints.includes(place) && !MOVE[id].jump), is = /s$/.test(name) ? "are" : "is";
    const ask = () => {
      store.setPain(place, now, false, true);
      show(`<h1 class="big stack">Oh no, your ${name}.</h1><p class="lede" style="margin-top:18px">Sit down and take a breath. We'll look after it together. How does it feel?</p><div class="chips" style="margin-top:28px"><button class="chip" data-f="dull">Dull or stiff<small>It aches a little</small></button><button class="chip" data-f="sharp">Sharp<small>It hurts when I move it</small></button><button class="chip" data-f="bad">Swollen, or I fell<small>Something is wrong</small></button></div>${row(`<button class="link" id="no">It doesn't hurt after all</button>`)}${other}`);
      line("painfeel"); $("#no", view).onclick = () => { store.setPain(place, now, true); go("/today"); };
      $$("[data-f]", view).forEach((b) => (b.onclick = () => { wake(); if (b.dataset.f === "dull") kinder(); else { if (b.dataset.f === "bad") store.setPain(place, now); help(b.dataset.f); } }));
    };
    const kinder = () => {
      const ids = gentle(place, resting(store.me, store.log, now, store.pains));
      show(`<h1 class="big stack">Let's be kind to it.</h1><p class="lede" style="margin-top:18px">Shake it out and drink some water. Feeling up to it? These leave your ${name} alone. Stop if anything hurts.</p><div class="kind">${ids.map((id) => `<div><canvas data-m="${id}" aria-hidden="true"></canvas><b>${MOVE[id].name}</b><small>${MOVE[id].base[0]}, slowly</small></div>`).join("")}</div>${row(`<a class="btn" href="#/go/ease-${place}">Try these gently</a><button class="link" id="still">It still hurts</button>`)}`);
      minis = $$("[data-m]", view).map((c) => { const s = fig(c, { layers: 3, colours: hues(g), anchor: "middle" }); s.loop(c.dataset.m); return s; }); line("painkind", { now: true }); $(".btn", view).onclick = (e) => { if (e.currentTarget.hash === location.hash) dispatchEvent(new HashChangeEvent("hashchange")); }; $("#still", view).onclick = () => help("dull");
    };
    const help = (how) => {
      minis.forEach((s) => s.stop()); minis = [];
      show(`<h1 class="big stack">Let's get you some help.</h1><p class="lede" style="margin-top:18px">${how === "bad" ? `Please show it to a doctor today. Your ${name} moves are out of the plan until you tell me it's better.` : `Nothing more on that ${name} today. When shall we look at it again?`}</p><div class="chips" style="margin-top:28px"><button class="chip" data-w="tonight">Tonight<small>Add to my calendar</small></button><button class="chip" data-w="tomorrow">Tomorrow, 8 am<small>Add to my calendar</small></button><a class="chip" target="_blank" rel="noopener" href="https://www.google.com/maps/search/physiotherapist+near+me">Find a physio<small>Near me, on the map</small></a></div>${DOCTOR}${row(`<a class="btn" href="#/today">I'll rest now</a>${how === "bad" ? "" : `<button class="link" id="plan">Change my plan around it</button>`}`)}`);
      line("painhelp", { now: true }); $$("[data-w]", view).forEach((b) => (b.onclick = () => { checkIn(name, b.dataset.w); b.setAttribute("aria-pressed", "true"); f.mood = "proud"; f.still("face-proud"); toast("It's in a calendar file. Open it to save the reminder."); })); $("#plan", view)?.addEventListener("click", changed);
    };
    const changed = () => {
      store.setPain(place, now); show(`<h1 class="big stack">Your plan now goes around it.</h1><p class="lede" style="margin-top:18px">I'll ask how your ${name} ${is} tomorrow, before anything comes back.</p>${DOCTOR}${row(`<a class="btn" href="#/today">See the new plan</a>`)}
        <h2 class="mid" style="margin-top:48px">Left out for now</h2><p class="lede" style="margin-top:8px">${out.map((id) => MOVE[id].name).join(", ")}.</p><h2 class="mid" style="margin-top:32px">Still fine</h2><p class="lede" style="margin-top:8px">${fine.slice(0, 9).map((id) => `<a href="#/moves/${id}">${MOVE[id].name}</a>`).join(", ")}. Stop if any of them hurts too.</p>`); line("painstill", { now: true });
    };
    let minis = []; ask(); return () => { minis.forEach((s) => s.stop()); tidyUp([f])(); };
  }
  return tidyUp([f]);
}

export function done(view, go, x) {
  if (!x) { location.hash = "#/today"; return () => {}; }
  if (x.kid) return played(view, x);
  const reps = x.moves.reduce((s, m) => s + (MOVE[m.id].unit === "reps" ? m.total : 0), 0), hold = x.moves.reduce((s, m) => s + (MOVE[m.id].unit === "seconds" ? m.total : 0), 0), g = x.finished ? ground() : "teal", n = streak(store.me, store.log, day()), scored = x.moves.filter((m) => m.form !== undefined), form = scored.length ? Math.round(scored.reduce((s, m) => s + m.form, 0) / scored.length) : 0, got = badges(store.me, store.log, day(), store.excuses).filter((b) => b.got), fresh = x.only ? [] : got.filter((b) => !store.seen.includes(b.id)); if (fresh.length) store.setSeen(got.map((b) => b.id));
  document.body.className = g; const key = x.hurt ? null : x.finished ? "win" : "short", big = reps || hold;
  view.innerHTML = `<section class="page done ${g}" style="display:grid;gap:30px;align-content:center"><div class="today" style="min-height:0"><div class="top" style="grid-row:auto;min-height:0"><div><h1 class="giant" id="big">${big}</h1><p class="mid">${reps ? plural(reps, "rep") : "seconds held"}. ${x.hurt ? "Rest now." : x.finished ? "All of it." : "It counts."}</p></div><canvas class="fig" aria-hidden="true"></canvas></div>
    <div><p class="bubble" id="bubble" ${key ? "" : "hidden"}></p><ul class="planlist" style="margin:20px 0">${x.moves.map((m) => `<li><canvas data-m="${m.id}" aria-hidden="true"></canvas><b>${MOVE[m.id].name}</b><small>${m.fix ? `Next time: ${FIXED[m.fix]}` : m.form === 100 ? "Every one clean" : m.done >= m.target ? "Target reached" : `Target was ${m.target} a set`}</small><span class="n">${m.total}<i style="margin:0 0 0 .1em">${unit(m.id)}</i></span></li>`).join("")}</ul>
    ${x.only || !x.mins ? "" : `<div class="facts" style="margin:0 0 30px"><div><b>${x.mins}</b><span>${x.mins === 1 ? "minute" : "minutes"}</span></div><div><b>${burned(x.moves, store.weight.at(-1)?.kg)}</b><span>kcal, roughly</span></div>${x.hr ? `<div><b>${x.hr.avg}</b><span>heart rate, ${x.hr.max} at most</span></div>` : ""}${form ? `<div><b>${form}<small>%</small></b><span>clean reps</span></div>` : ""}</div>`}
    <div style="display:flex;gap:22px;flex-wrap:wrap;align-items:center"><a class="btn" href="${x.only ? `#/moves/${x.only}` : "#/today"}">${x.only ? "Back" : "See you next time"}</a><button class="link" id="card">Save as a picture</button>${x.only ? "" : '<a class="link" href="#/you">What it means</a>'}</div>${fresh.length ? `<p class="mid" style="margin-top:28px">New badge: ${fresh.map((b) => b.name).join(", ")}</p>` : ""}${n > 1 && !x.only ? `<p class="mid" style="margin-top:28px">${plural(n, "day")} in a row</p>` : ""}</div></div></section>`;
  $("#big", view).style.textShadow = Array.from({ length: Math.min(14, big) }, (_, i) => `${-(i + 1) * 0.016}em ${-(i + 1) * 0.016}em 0 ${hues(g)[i % 6]}`).join(",");
  const mood = x.hurt ? "care" : x.finished ? "laugh" : "proud", f = fig($(".fig", view), { colours: hues(g), layers: 6, spread: 0.04 }); f.mood = mood; f.still("face-" + mood); voice.onlevel = (l) => f.talk(l);
  const minis = $$("[data-m]", view).map((c) => { const s = fig(c, { layers: 2, colours: hues(g), anchor: "middle" }); s.best(c.dataset.m); return s; });
  if (key) { text(key).then((t) => { const b = $("#bubble", view); if (b) b.textContent = t; }); line(key); if (fresh.length) line("badge"); }
  $("#card", view).onclick = async () => {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const t = c.getContext("2d"), css = getComputedStyle(document.body); t.fillStyle = css.getPropertyValue("--bg"); t.fillRect(0, 0, 1080, 1350);
    t.font = "800 520px Anek"; t.letterSpacing = "-26px"; for (let i = 8; i >= 0; i--) { t.fillStyle = i ? hues(g)[(i - 1) % 6] : "#0C0A10"; t.fillText(big, 130 - i * 9, 560 - i * 9); }
    t.letterSpacing = "-2px"; t.font = "800 76px Anek"; t.fillText(reps ? "reps. No excuses." : "seconds. No excuses.", 78, 680); t.font = "600 42px Anek"; t.fillText(`Ek Aur! with Coach ${COACH[who()].name}`, 80, 1270);
    const src = f.canvas; t.drawImage(src, 1080 - (640 * src.width) / src.height - 10, 710, (640 * src.width) / src.height, 640);
    c.toBlob(async (b) => { const file = new File([b], "ek-aur.png", { type: "image/png" }); const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: "ek-aur.png" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); });
  };
  return tidyUp([f, ...minis]);
}

export function you(view, go) {
  const me = store.me, now = day(), t = totals(store.log), n = streak(me, store.log, now), ex = store.excuses, won = ex.filter((x) => x.won).length, judged = ex.filter((x) => x.won !== null).length;
  document.body.className = "teal"; const say2 = { tired: "Tired", busy: "Busy", bored: "Bored", later: "Later", quit: "Wanted to stop", pain: "Pain", other: "Something else" };
  const best = Object.entries(t.best).filter(([id, v]) => v > 0 && MOVE[id].part !== "stretch"), bd = badges(me, store.log, now, ex), cal = calendar(store.log, now), kg = store.weight, mins = Math.round(store.log.reduce((s, x) => s + (x.mins || spent(x.moves || [])), 0)), scores = store.log.flatMap((x) => x.moves || []).filter((m) => m.form !== undefined), form = scores.length ? Math.round(scores.slice(-12).reduce((s, m) => s + m.form, 0) / Math.min(12, scores.length)) : null;
  view.innerHTML = `<section class="page teal"><h1 class="big stack">${n ? `${plural(n, "day")} strong.` : "Day one is waiting."}</h1>
    <div id="dash"></div>
    <div class="sect"><h2 class="mid">All of it so far</h2><div class="facts" style="margin-top:22px"><div><b>${t.reps}</b><span>reps so far</span></div><div><b>${t.days}</b><span>${t.days === 1 ? "workout" : "workouts"}</span></div><div><b>${mins}</b><span>minutes</span></div><div><b>${ex.length}</b><span>${ex.length === 1 ? "excuse" : "excuses"}${judged ? `, ${won} beaten` : ""}</span></div>${form === null ? "" : `<div><b>${form}<small>%</small></b><span>clean reps lately</span></div>`}</div></div>
    <div class="sect"><h2 class="mid">Badges</h2><ul class="badges">${bd.map((b) => `<li class="${b.got ? "got" : ""}"><b>${b.name}</b><small>${b.how}</small></li>`).join("")}</ul></div>
    <div class="sect"><h2 class="mid">Last five weeks</h2><ol class="cal" aria-label="Days you trained">${cal.map((d) => `<li class="${d.n ? "on" : ""} ${d.today ? "now" : ""} ${d.future ? "later" : ""}"><span class="sr">${d.day}: ${d.n ? plural(d.n, "move") : "none"}</span><i aria-hidden="true">${+d.day.slice(8)}</i></li>`).join("")}</ol></div>
    <div class="sect"><h2 class="mid">Weight</h2>${kg.length > 1 ? `<svg class="line" viewBox="0 0 600 180" role="img" aria-label="Weight from ${kg[0].kg} to ${kg.at(-1).kg} kilos">${(() => { const l = kg.slice(-30), lo = Math.min(...l.map((x) => x.kg)) - 1, hi = Math.max(...l.map((x) => x.kg)) + 1, X = (i) => 14 + (i * 572) / (l.length - 1), Y = (v) => 164 - ((v - lo) / (hi - lo)) * 148; return `<polyline points="${l.map((x, i) => `${X(i)},${Y(x.kg)}`).join(" ")}" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/><circle cx="${X(l.length - 1)}" cy="${Y(l.at(-1).kg)}" r="12" fill="#F2382C" stroke="currentColor" stroke-width="5"/>`; })()}</svg>` : ""}<form id="kg" class="inlineform"><input class="field less" inputmode="decimal" placeholder="${kg.length ? `${kg.at(-1).kg} kg last time` : "Your weight in kg, if you like"}" aria-label="Weight in kilos"><button class="btn small">Add</button></form><p style="font-size:17px;margin-top:12px">Only used to guess energy and protein. It changes slowly, so once a week is plenty.</p></div>
    ${best.length ? `<div class="sect"><h2 class="mid">Best in one set</h2><div class="facts" style="margin-top:22px">${best.map(([id, v]) => `<div><b style="font-size:clamp(44px,5vw,72px)">${v}</b><span>${MOVE[id].say}${unit(id) ? ", seconds" : ""}</span></div>`).join("")}</div></div>` : ""}
    <div class="sect"><h2 class="mid">The excuse diary</h2>${ex.length ? `<ul class="diary" style="margin-top:16px">${ex.slice(-8).reverse().map((x) => `<li><q>${esc(x.text)}</q><span>${say2[x.kind] || "Said"}${x.move ? `, during ${MOVE[x.move]?.say}` : ""}. ${x.won === null ? new Date(x.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : x.won ? "Did it anyway." : "The excuse won."}</span></li>`).join("")}</ul>` : `<p class="lede" style="margin-top:12px">Empty. Either you're a saint or you haven't started.</p>`}</div>
    <div class="sect set"><h2 class="mid" style="margin-bottom:18px">Settings</h2>
      <div class="row"><b>Coach</b><div class="chips" role="radiogroup" aria-label="Coach">${Object.entries(COACH).map(([id, c]) => `<button class="chip" role="radio" data-k="coach" data-v="${id}" aria-checked="${me.coach === id}">${c.name}</button>`).join("")}</div></div>
      <div class="row"><b>Language</b><div class="chips" role="radiogroup" aria-label="Language">${Object.entries(LANGS).map(([id, [own]]) => `<button class="chip" role="radio" data-k="lang" data-v="${id}" aria-checked="${me.lang === id}" lang="${id}">${own}</button>`).join("")}</div></div>
      <div class="row"><b>How long a day</b><div class="chips" role="radiogroup" aria-label="Minutes a day">${[5, 10, 20].map((n) => `<button class="chip" role="radio" data-k="mins" data-v="${n}" aria-checked="${(me.mins || 10) === n}">${n} min</button>`).join("")}</div></div>
      <div class="row"><label class="tick"><input type="checkbox" id="quiet" ${me.quiet ? "checked" : ""}>No jumping, I have neighbours</label></div>
      <div class="row"><b>Remind me</b><form id="cal" class="inlineform"><input type="time" class="key" value="${me.at || "07:00"}" aria-label="Time"><button class="btn small">Add to my calendar</button></form><p style="font-size:16px">Makes a repeating event for ${(me.days || [1, 3, 5]).map((d) => DAYS[d].slice(0, 3)).join(", ")}. Open the file and your phone does the rest.</p></div>
      <div class="row"><b>My plan</b><div style="display:flex;gap:24px;flex-wrap:wrap"><button class="link" id="redo">Change my goal, level, days or sore spots</button></div></div>
      <div class="row"><label for="key">Your own Sarvam key, if this site runs out of credits</label><input class="key mono" id="key" type="password" autocomplete="off" spellcheck="false" placeholder="Kept in this browser only" value="${esc(store.key)}"><p style="font-size:16px">It is sent with your requests and never saved on the server.</p></div>
      <div class="row"><b>My data</b><div style="display:flex;gap:24px;flex-wrap:wrap"><button class="link" id="save">Download it</button><button class="link" id="wipe">Delete everything</button></div></div></div></section>`;
  $$("[data-k]", view).forEach((b) => (b.onclick = () => { wake(); store.setMe({ [b.dataset.k]: b.dataset.k === "mins" ? +b.dataset.v : b.dataset.v }); $$(`[data-k=${b.dataset.k}]`, view).forEach((x) => x.setAttribute("aria-checked", x === b)); if (b.dataset.k !== "mins") line("hello", { now: true }); }));
  $("#quiet", view).onchange = (e) => { store.setMe({ quiet: e.target.checked }); toast(e.target.checked ? "Jumps are out of your plan." : "Jumps are back in."); };
  $("#kg", view).onsubmit = (e) => { e.preventDefault(); const v = Math.round(parseFloat($("#kg input", view).value.replace(",", ".")) * 10) / 10; if (!(v >= 25 && v <= 300)) { toast("Write it in kilos, like 64.5"); return; } store.addWeight(now, v); go("/you"); };
  $("#cal", view).onsubmit = (e) => { e.preventDefault(); const at = $("#cal input", view).value || "07:00"; store.setMe({ at }); saveFile("ek-aur.ics", "text/calendar", reminder(at, me.days || [1, 3, 5], now)); };
  $("#key", view).onchange = (e) => { const k = e.target.value.trim(); if (k && !/^[\w-]{16,120}$/.test(k)) { toast("That key doesn't look right."); return; } store.setKey(k); toast(k ? "Key saved in this browser." : "Key removed."); };
  $("#redo", view).onclick = () => go("/start");
  $("#save", view).onclick = () => { saveFile("ek-aur.json", "application/json", store.export()); };
  const w = $("#wipe", view); w.onclick = () => { if (w.dataset.sure) { store.wipe(); go("/"); } else { w.dataset.sure = 1; w.textContent = "Tap again to delete it all"; } };
  const off = dashboard($("#dash", view), go, () => go("/you")), bye = tidyUp([]); return () => { off(); bye(); };
}

function saveFile(name, type, body) { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([body], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
// A calendar file with one repeating event on the chosen days
export function reminder(at, days, from) {
  const D = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"], first = Array.from({ length: 7 }, (_, i) => back(from, -i)).find((k) => days.includes(new Date(k + "T12:00").getDay())) || from, stamp = `${first.replaceAll("-", "")}T${at.replace(":", "")}00`;
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ek Aur//EN", "BEGIN:VEVENT", "UID:ek-aur-plan", `DTSTAMP:${from.replaceAll("-", "")}T000000Z`, `DTSTART:${stamp}`, "DURATION:PT15M", `RRULE:FREQ=WEEKLY;BYDAY=${days.map((d) => D[d]).join(",")}`, "SUMMARY:Ek aur! Your coach is waiting", `DESCRIPTION:${location.origin}/#/today`, "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:Ek aur!", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
