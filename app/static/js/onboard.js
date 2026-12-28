import { $, $$, esc, fig, hues, COACH, LANGS, MIC, toast } from "./ui.js";
import { store } from "./store.js";
import { JOINTS } from "./plan.js";
import { say, line, wake, record, talk, hush, voice, closeMic } from "./sound.js";

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], ORDER = [1, 2, 3, 4, 5, 6, 0];
const me = () => store.me || {};
const radio = (name, value, now, html, cls = "chip") => `<button type="button" class="${cls}" role="radio" aria-checked="${value === now}" data-set="${name}" data-v="${value}">${html}</button>`;

const STEPS = [
  { ground: "dark", ok: () => me().coach, head: "Who's coaching you?", html: () => `
      <div class="chips" role="radiogroup" aria-label="You are"><span class="lede" style="align-self:center">I'm a</span>${radio("sex", "man", me().sex, "Man")}${radio("sex", "woman", me().sex, "Woman")}</div>
      <div class="two" role="radiogroup" aria-label="Coach">${Object.entries(COACH).map(([id, c]) => `<button type="button" class="pick ${c.ground}" role="radio" aria-checked="${me().coach === id}" data-set="coach" data-v="${id}"><canvas data-who="${id}"></canvas><span>${c.name}<small>${id === "arjun" ? "Charming, strict" : "Quick, unfoolable"}</small></span></button>`).join("")}</div>`,
    full: true,
    draw: (el) => $$("canvas", el).forEach((c) => fig(c, { who: c.dataset.who, colours: hues(COACH[c.dataset.who].ground), layers: 3 }).still("pose-point")),
    set: (k, v) => { if (k === "sex") store.setMe({ coach: v === "man" ? "arjun" : "tara" }); } },
  { ok: () => me().lang, head: "Which language should I shout in?", face: true, html: () => `<div class="chips" role="radiogroup" aria-label="Language">${Object.entries(LANGS).map(([id, [own, en]]) => radio("lang", id, me().lang, `<span lang="${id}" title="${en}">${own}</span>`)).join("")}</div>`,
    set: () => line("hello", { now: true }) },
  { ground: "teal", ok: () => me().name?.trim(), head: "And you are?", html: () => `<label><span class="sr">Your name</span><input class="field" id="name" maxlength="20" autocomplete="given-name" placeholder="Your name" value="${esc(me().name || "")}"></label><p class="lede">So I know who to call out when the reps slow down.</p>`,
    draw: (el) => { const i = $("#name", el); i.addEventListener("input", () => { store.setMe({ name: i.value.trim() }); el.dispatchEvent(new Event("changed")); }); } },
  { head: "What are we doing this for?", face: true, ok: () => me().goal, html: () => `<div class="chips col" role="radiogroup" aria-label="Goal">${[["strong", "Get stronger", "Squats, push-ups, planks"], ["lean", "Get my breath back", "Faster moves, more sweat"], ["move", "Just move more", "Short, gentle, every time"], ["back", "Undo all that sitting", "Back, hips and shoulders"]].map(([v, a, b]) => radio("goal", v, me().goal, `${a}<small>${b}</small>`)).join("")}</div>` },
  { ground: "teal", head: "Be honest. How often do you exercise?", ok: () => me().level, html: () => `<div class="chips col" role="radiogroup" aria-label="Level">${[["1", "The sofa knows me", "2 short sets of everything"], ["2", "Now and then", "3 sets, more reps"], ["3", "Most weeks", "3 sets, many reps"]].map(([v, a, b]) => radio("level", v, String(me().level || ""), `${a}<small>${b}</small>`)).join("")}</div>` },
  { head: "Which days are ours?", ok: () => me().days?.length, html: () => `<div class="chips" role="group" aria-label="Days">${ORDER.map((d) => `<button type="button" class="chip" aria-pressed="${!!me().days?.includes(d)}" data-day="${d}">${DAY[d]}</button>`).join("")}</div><p class="lede" id="dayline"></p><div class="chips" role="radiogroup" aria-label="Minutes a day">${[5, 10, 20].map((n) => radio("mins", String(n), String(me().mins || 10), `${n} minutes`)).join("")}</div><label class="tick"><input type="checkbox" id="quiet" ${me().quiet ? "checked" : ""}>No jumping, I have neighbours</label>`,
    draw: (el) => { $("#quiet", el).onchange = (e) => store.setMe({ quiet: e.target.checked }); if (!me().mins) store.setMe({ mins: 10 }); if (!me().days) store.setMe({ days: [1, 3, 5] }); const show = () => { const n = me().days.length; $("#dayline", el).textContent = n === 0 ? "Pick at least one." : n > 5 ? "Your body grows on rest days. Leave one free." : `${n} ${n === 1 ? "day" : "days"} a week. Rest days never break your streak.`; $$("[data-day]", el).forEach((b) => b.setAttribute("aria-pressed", me().days.includes(+b.dataset.day))); el.dispatchEvent(new Event("changed")); };
      $$("[data-day]", el).forEach((b) => (b.onclick = () => { const d = +b.dataset.day, s = me().days; store.setMe({ days: s.includes(d) ? s.filter((x) => x !== d) : [...s, d] }); show(); })); show(); } },
  { ground: "teal", head: "Anything that hurts?", ok: () => true, html: () => `<div class="chips" role="group" aria-label="Sore places">${Object.entries(JOINTS).map(([v, t]) => `<button type="button" class="chip" aria-pressed="${!!me().sore?.includes(v)}" data-sore="${v}">${t}</button>`).join("")}</div><p class="lede">I leave out moves that load it. If you're pregnant, unwell or under treatment, ask your doctor before you start. I'm a coach, not a doctor.</p>`,
    draw: (el) => $$("[data-sore]", el).forEach((b) => (b.onclick = () => { const v = b.dataset.sore, s = me().sore || []; store.setMe({ sore: s.includes(v) ? s.filter((x) => x !== v) : [...s, v] }); b.setAttribute("aria-pressed", me().sore.includes(v)); })) },
  { head: "Give me your best excuse.", face: true, ok: () => true, html: () => `<p class="lede" id="reply">Say why you can't work out today. Out loud. I dare you.</p><div style="display:flex;gap:18px;align-items:center"><button type="button" class="mic" id="mic" aria-label="Speak your excuse">${MIC}</button><form id="typed" style="flex:1"><label><span class="sr">Or type it</span><input class="field less" maxlength="120" placeholder="or type it here"></label></form></div>`,
    draw: (el, face) => {
      const out = $("#reply", el), mic = $("#mic", el); let signal = null, busy = false;
      const ask = async (o) => {
        busy = true; out.textContent = "Hmm…"; face.mood = "smirk"; face.talk(0);
        try {
          const r = await talk(o); if (!el.isConnected) return;
          if (!r.heard) { out.textContent = "I heard nothing. Closer to the phone?"; return; }
          store.addExcuse({ at: Date.now(), text: r.heard, kind: r.kind, move: "", won: null });
          out.innerHTML = `<span class="mono" style="font-size:16px">You: ${esc(r.heard)}</span><br><b lang="${me().lang}">${esc(r.say)}</b>`; say(r.say, { now: true });
        } catch (e) { out.textContent = e.message; } finally { busy = false; }
      };
      mic.onclick = async () => {
        if (busy) return; wake(); if (signal) { signal.stop?.(); return; }
        hush(); signal = {}; mic.classList.add("on"); out.textContent = "Listening…";
        try { const a = await record({ signal, onlevel: (v) => mic.style.setProperty("--v", v) }); mic.classList.remove("on"); signal = null; closeMic(); if (!el.isConnected) return; if (a) await ask({ audio: a }); else out.textContent = "I heard nothing. Closer to the phone?"; }
        catch { signal = null; mic.classList.remove("on"); out.textContent = "The microphone is blocked. You can type it instead."; }
      };
      $("#typed", el).onsubmit = (e) => { e.preventDefault(); const t = $("input", e.target).value.trim(); if (t && !busy) { wake(); ask({ text: t }); } };
    } },
  { ground: "dark", head: "Sign here.", next: "I'm in", ok: () => true, html: () => `<p class="big stack" style="font-size:clamp(34px,5.4vw,84px);line-height:1">I, ${esc(me().name || "me")}, will not say “from Monday”.</p><p class="lede">${me().days?.length || 3} days a week with ${COACH[me().coach || "arjun"].name}. Everything I log stays on this device. The camera picture never leaves it. Only what I say to my coach is sent to Sarvam, to be understood and answered.</p>` },
];

export function onboard(view, go) {
  let n = 0, face = null;
  const show = () => {
    const s = STEPS[n], g = s.ground || COACH[me().coach || "arjun"].ground;
    voice.onlevel = null; face?.stop(); face = null;
    view.innerHTML = `<section class="ask ${g}"><div class="steps"><button type="button" id="back">${n ? "Back" : "Close"}</button>${STEPS.map((_, i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div>
      <h1 class="big stack" style="--s:.028em;padding:.1em 0 0 .08em">${s.head}</h1><div class="body in ${s.face ? "split" : ""} ${s.full ? "full" : ""}">${s.face ? '<canvas class="face"></canvas>' : ""}${s.html()}</div>
      <div class="go"><button type="button" class="btn" id="next">${s.next || "Next"}</button></div></section>`;
    document.body.className = g;
    const el = $(".ask", view), next = $("#next", view), body = $(".body", view);
    if (s.face) { face = fig($(".face", view), { colours: hues(g) }); face.still(n > 5 ? "face-smirk" : "face-calm"); if (n > 5) face.mood = "smirk"; voice.onlevel = (l) => face?.talk(l); }
    const check = () => { next.disabled = !s.ok(); };
    body.addEventListener("changed", check);
    $$("[data-set]", body).forEach((b) => b.addEventListener("click", () => {
      wake(); const k = b.dataset.set, v = b.dataset.v; store.setMe({ [k]: k === "level" || k === "mins" ? +v : v }); s.set?.(k, v);
      $$("[data-set]", body).forEach((x) => { const now = x.dataset.set === "coach" ? me().coach : String(me()[x.dataset.set] ?? ""); x.setAttribute("aria-checked", x.dataset.v === now); }); check();
    }));
    s.draw?.(body, face); check();
    $("#back", view).onclick = () => { hush(); closeMic(); if (n) { n--; show(); } else go("/"); };
    const on = () => { if (next.disabled) return; wake(); hush(); closeMic(); if (n < STEPS.length - 1) { n++; show(); if (n === 1 && me().lang) line("hello", { now: true }); } else { store.setMe({ since: store.me.since || Date.now(), ready: true }); go("/today"); } };
    next.onclick = on; el.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "name") on(); });
    scrollTo(0, 0); $("h1", el).tabIndex = -1; if (n) $("h1", el).focus({ preventScroll: true });
  };
  if (!store.me?.lang) store.setMe({ lang: "hi-IN" });
  show();
  return () => { voice.onlevel = null; hush(); closeMic(); face?.stop(); };
}
