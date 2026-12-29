// The coach outside a workout. Hears a request on any page, does it, and says so. Everything it changes can be undone.
import { $, esc, fig, hues, who, COACH, MIC, toast, plural } from "./ui.js";
import { store } from "./store.js";
import { MOVE, plan, streak, totals, day, stand_in, resting, JOINTS } from "./plan.js";
import { advice, compare, journey } from "./insights.js";
import { state } from "./workout.js";
import { say, wake, hush, voice, record, closeMic, head } from "./sound.js";

// The few facts the coach may talk about. Nothing else leaves the phone.
export function facts() {
  const d = day(), me = store.me, p = plan(me, store.log, d, state()), t = totals(store.log), last = store.log.at(-1), eaten = store.food(d).flatMap((x) => x.items);
  const w = compare(store.log, [], d), j = journey(me, store.log), tip = advice({ me, log: store.log, excuses: store.excuses, pains: store.pains, today: d })[0]; // what other apps know stays out of this
  return [
    `Today's plan: ${p.moves.map((m) => `${MOVE[m.id].name} ${m.target}`).join(", ")}, about ${p.minutes} minutes`, p.restDay ? "Today is a planned rest day" : "", store.log.some((x) => x.day === d && x.finished) ? "Today's workout is done" : "Today's workout is not done yet",
    `Streak ${plural(streak(me, store.log, d), "day")}`, `${t.reps} reps in ${plural(t.days, "workout")} so far`, `Last 7 days ${w.now.reps} reps, the 7 before ${w.before.reps}`, `Level ${j.name}, ${j.good} of ${j.of} solid workouts towards the next`, `Best advice now: ${tip.title} ${tip.why}`, last ? `Last workout ${last.day === d ? "today" : last.day}: ${last.moves.map((m) => `${MOVE[m.id]?.name} ${m.done}`).slice(0, 4).join(", ")}` : "No workouts yet",
    `Water today ${plural(store.water(d), "glass", "glasses")}`, eaten.length ? `Eaten today: ${eaten.map((x) => x.name).slice(0, 6).join(", ")}, roughly ${eaten.reduce((s, x) => s + x.protein, 0)} g protein` : "", p.resting.length ? `Resting: ${p.resting.join(", ")}` : "", p.program ? `Program: ${p.program.name}, session ${p.program.done + 1} of 12` : "",
  ].filter(Boolean).join(". ").slice(0, 880);
}

export async function request({ audio, text = "" }) {
  const f = new FormData(), me = store.me || {};
  if (audio) f.append("audio", audio, "a"); f.append("text", text.slice(0, 380)); f.append("who", me.coach || "arjun"); f.append("lang", me.lang || "hi-IN"); f.append("name", me.name || ""); f.append("facts", facts());
  const r = await fetch("/api/trainer", { method: "POST", body: f, headers: head() });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || "The coach could not hear you.");
  return r.json();
}

// Does what was asked. Returns what to show: a note, a way back, and where to go next.
export function act(r) {
  const d = day(), me = store.me, was = store.mood(d);
  const mood = (m, note) => { store.setMood(d, m); return { note, undo: () => store.setMood(d, was) }; };
  switch (r.do) {
    case "start": return { note: "Opening today's workout", to: "/go" };
    case "lighter": { const m = mood("tired", ""); m.note = `Lighter today: ${plan(me, store.log, d, state()).moves.map((x) => `${MOVE[x.id].name} ${x.target}`).join(", ")}`; return m; }
    case "harder": return mood("great", "A little extra added to today");
    case "swap": {
      const p = plan(me, store.log, d, state()), rest = resting(me, store.log, d, store.pains), hit = p.moves.find((m) => m.id === r.move); if (!hit) { const t = `${MOVE[r.move]?.name || "That"} isn't in today's plan. Today is ${p.moves.map((m) => MOVE[m.id].name).join(", ")}.`; return { say: t, note: "Nothing changed" }; }
      const to = stand_in(r.move, (id) => !MOVE[id].joints.some((j) => rest.has(j)) && !(me.quiet && MOVE[id].jump), p.all.map((m) => m.id)), swaps = store.swaps(d), from = Object.keys(swaps).find((k) => swaps[k] === r.move) || r.move;
      if (!to) return { note: "Nothing safe to swap it with today" }; store.setSwap(d, from, to); return { note: `${MOVE[r.move].name} is out, ${MOVE[to].name} is in`, undo: () => store.setSwap(d, from, r.move) };
    }
    case "show": return MOVE[r.move] ? { note: `Opening ${MOVE[r.move].name}`, to: "/moves/" + r.move } : {};
    case "water": { const n = store.water(d); store.setWater(d, n + (r.glasses || 1)); return { note: `Water today: ${plural(store.water(d), "glass", "glasses")}`, undo: () => store.setWater(d, n) }; }
    case "food": { if (!r.food?.length) return {}; const at = Date.now(); store.addFood({ at, day: d, text: r.heard, items: r.food }); return { note: `Noted: ${r.food.map((x) => x.name).join(", ")}`, undo: () => store.dropFood(at), link: ["#/food", "See today's food"] }; }
    case "stretch": return { note: "Opening a short stretch", to: "/go/q-sleep" };
    case "abs": return { note: "Opening Just abs", to: "/go/q-abs" };
    case "sweat": return { note: "Opening Sweat, fast", to: "/go/q-sweat" };
    case "progress": return { link: ["#/you", "See everything"] };
    case "pain": return { to: "/pain/" + (r.red ? "red" : JOINTS[r.place] ? r.place : ""), soon: r.red };
    case "excuse": store.addExcuse({ at: Date.now(), text: r.heard, kind: "later", move: "", won: null }); return { link: ["#/go", "Fine, let's go"] };
    default: return {};
  }
}
export const MOOD = { pain: "care", excuse: "smirk", food: "proud", water: "proud", progress: "proud", harder: "laugh", lighter: "care", start: "laugh" };

// Wires a microphone button and a text box to the coach. Used by the sheet and by the full page.
export function converse({ mic, form, heard, said, extra, face, go, onchange = () => {}, close = () => {} }) {
  let signal = null, busy = false, live = true;
  const ask = async (o) => {
    busy = true; heard.textContent = o.text ? `You: ${o.text}` : ""; said.textContent = "…"; extra.innerHTML = "";
    try {
      const r = await request(o); if (!live) return;
      if (!r.heard) { said.textContent = "I heard nothing. Come closer and try again."; return; }
      heard.textContent = `You: ${r.heard}`; said.textContent = r.say; if (face) { face.mood = MOOD[r.do] || "calm"; face.talk(0); }
      const a = act(r), talked = a.say ? Promise.resolve() : say(r.say, { now: true }); if (a.say) said.textContent = a.say; onchange();
      extra.innerHTML = `${a.note ? `<span class="note">${esc(a.note)}</span>` : ""}${a.undo ? '<button type="button" class="link" data-undo>Undo</button>' : ""}${a.link ? `<a class="link" href="${a.link[0]}" data-on>${esc(a.link[1])}</a>` : ""}`;
      const u = $("[data-undo]", extra); if (u) u.onclick = () => { a.undo(); extra.innerHTML = '<span class="note">Undone</span>'; onchange(); }; const l = $("[data-on]", extra); if (l) l.onclick = close;
      if (a.to) { if (!a.soon) await Promise.race([talked, new Promise((d) => setTimeout(d, 5200))]); if (!live) return; if (!a.soon && voice.muted) await new Promise((d) => setTimeout(d, 1200)); close(true); go(a.to); }
    } catch (e) { said.textContent = e.message; } finally { busy = false; }
  };
  const listen = async () => {
    if (busy) return; wake(); if (signal) { signal.stop?.(); return; }
    hush(); signal = {}; mic.classList.add("on"); said.textContent = "Listening…"; heard.textContent = ""; extra.innerHTML = ""; if (face) { face.mood = "calm"; face.talk(0); }
    try { const a = await record({ signal, longest: 14000, onlevel: (v) => mic.style.setProperty("--v", v) }); signal = null; mic.classList.remove("on"); closeMic(); if (!live) return; if (a) await ask({ audio: a }); else said.textContent = "I heard nothing. Come closer and try again."; }
    catch { signal = null; mic.classList.remove("on"); said.textContent = "The microphone is blocked. You can type instead."; }
  };
  mic.onclick = listen;
  form.onsubmit = (e) => { e.preventDefault(); const i = $("input", form), t = i.value.trim(); if (!t || busy) return; wake(); hush(); i.value = ""; ask({ text: t }); };
  return { listen, ask, stop() { live = false; signal?.cancel?.(); closeMic(); } };
}

// The button that floats on every page, and the sheet it opens.
export function floating(go, refresh) {
  const b = document.createElement("button"); b.className = "call"; b.type = "button"; b.hidden = true; document.body.append(b); let sheet = null;
  const shut = (moving) => { if (!sheet) return; const s = sheet; sheet = null; s.talk.stop(); s.face.stop(); voice.onlevel = null; if (!moving) hush(); s.el.remove(); removeEventListener("keydown", s.key); if (!moving) { refresh(); b.focus?.(); } };
  b.onclick = () => {
    wake(); const c = COACH[who()], el = document.createElement("div"); el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", `Talk to ${c.name}`);
    el.innerHTML = `<div class="card ${c.ground}"><button type="button" class="x" aria-label="Close">Close</button><canvas class="fig" aria-hidden="true"></canvas><div class="words" aria-live="polite"><p class="heard"></p><p class="said"></p><div class="extra"></div></div><form><button type="button" class="mic" aria-label="Talk">${MIC}</button><input aria-label="Type to ${c.name}" maxlength="200" placeholder="or type"><button class="btn small">Send</button></form></div>`;
    document.body.append(el); const face = fig($(".fig", el), { colours: hues(c.ground), layers: 3 }); face.still("face-calm"); voice.onlevel = (l) => face.talk(l);
    const key = (e) => { if (e.key === "Escape") shut(); }; addEventListener("keydown", key);
    const talk = converse({ mic: $(".mic", el), form: $("form", el), heard: $(".heard", el), said: $(".said", el), extra: $(".extra", el), face, go, close: shut }); sheet = { el, face, talk, key };
    $(".x", el).onclick = () => shut(); el.onclick = (e) => { if (e.target === el) shut(); }; talk.listen();
  };
  return { show(on) { b.hidden = !on; if (on) b.innerHTML = `${MIC}<span>Ask ${COACH[who()].name}</span>`; }, shut };
}
