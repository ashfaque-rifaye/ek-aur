import { $, $$, toast } from "./ui.js";
import { store } from "./store.js";
import { day, back } from "./plan.js";
import { today, moves, move, style, kids, chat, food, pain, done, you } from "./screens.js";
import { floating } from "./trainer.js";
import { apps } from "./dash.js";
import { onboard } from "./onboard.js";
import { workout } from "./workout.js";
import { home } from "./home.js";

const view = $("#view"), tabs = $("#tabs"); let leave = null, passed = null;
const sample = new URLSearchParams(location.search).has("sample");
if (sample) { // made-up history, shown but never saved
  const beats = (ago) => { const line = Array.from({ length: 48 }, (_, i) => [i * 15, Math.round(88 + 58 * Math.min(1, i / 14) + 13 * Math.sin(i / 2.6) + ((i * ago * 7) % 5))]), v = line.map((l) => l[1]); return { avg: Math.round(v.reduce((a, b) => a + b) / 48), max: Math.max(...v), secs: 720, line, zones: [60, 105, 240, 285, 30] }; };
  const now = day(), mk = (ago, ...m) => ({ day: back(now, ago), at: Date.now() - ago * 864e5, pain: [], finished: true, mins: 9 + m.length, ...(ago % 2 ? { hr: beats(ago) } : {}), moves: m.map(([id, d, t]) => ({ id, done: d, target: t, total: d * 2, best: d, ...(id === "plank" ? {} : { form: ago > 8 ? 62 + ((d * 5) % 9) : ago > 3 ? 76 + ((d * 3) % 8) : d >= t ? 96 : 84, ...(id === "squat" ? { fix: "low", ...(ago < 4 ? { form: 85 - ago } : {}) } : {}) }) })) });
  store.use({ me: { coach: store.me?.coach || "tara", lang: store.me?.lang || "hi-IN", name: "Riya", goal: "strong", level: 1, age: 29, mins: 10, days: [0, 1, 2, 3, 4, 5, 6].filter((d) => d !== (new Date().getDay() + 1) % 7), sore: [], ready: true },
    log: [mk(13, ["squat", 6, 8], ["kneepush", 5, 5], ["bridge", 7, 8]), mk(11, ["lunge", 5, 6], ["plank", 10, 15]), mk(9, ["squat", 7, 7], ["bridge", 8, 8], ["punch", 20, 20]), mk(8, ["squat", 8, 8], ["pushup", 3, 4], ["jack", 10, 12]), mk(6, ["squat", 8, 8], ["pushup", 3, 4], ["bridge", 8, 8]), mk(5, ["lunge", 6, 6], ["plank", 15, 15]), mk(4, ["squat", 9, 9], ["bridge", 9, 9]), mk(3, ["squat", 10, 10], ["pushup", 4, 4], ["plank", 20, 20]), mk(2, ["lunge", 7, 7], ["pushup", 5, 5]), mk(1, ["squat", 11, 11], ["bridge", 10, 10], ["pushup", 5, 6])],
    excuses: [["कल से पक्का", "later", "squat", true], ["ऑफिस का कॉल आ रहा है", "busy", "pushup", true], ["बस अब नहीं होगा", "tired", "plank", false], ["मन नहीं है यार", "bored", "lunge", true]].map(([text, kind, m, won], i) => ({ at: Date.now() - (5 - i) * 864e5, text, kind, move: m, won })), outside: [["Walk", 1, 34, 2.8, 96], ["Run", 3, 26, 4.1, 148], ["Ride", 8, 52, 15.6, 131]].map(([kind, n, mins, km, hr]) => ({ from: "Strava", kind, mins, km, hr, day: back(now, n), at: Date.now() - n * 864e5 })), steps: Object.fromEntries([6240, 9120, 4870, 11300, 7450, 8800, 5310].map((v, i) => [back(now, 6 - i), v])), calm: { [back(now, 30)]: 74, [back(now, 14)]: 71, [back(now, 1)]: 68 }, water: { [now]: 4 }, weight: [21, 14, 7, 1].map((n, i) => ({ day: back(now, n), kg: [64.2, 63.8, 63.9, 63.1][i] })), food: [{ at: 1, day: now, text: "दो पराठे, दही और चाय", items: [{ name: "Paratha", amount: "2", kcal: 420, protein: 9, group: "grain" }, { name: "Curd", amount: "1 katori", kcal: 90, protein: 5, group: "dairy" }, { name: "Chai", amount: "1 cup", kcal: 60, protein: 2, group: "drink" }] }] });
  document.body.insertAdjacentHTML("beforeend", '<p class="sample">Made-up data. Nothing here is saved. <a href="/">Leave</a></p>'); document.documentElement.classList.add("sampled");
}
export function go(path, data) { passed = data; if (location.hash === "#" + path) show(); else location.hash = "#" + path; }

const call = floating((...x) => go(...x), () => show());
function show() {
  const [, a = "", b] = (location.hash.slice(1) || "/").split("/");
  leave?.(); leave = null; const x = passed; passed = null;
  const ready = store.me?.ready, tabbed = ["today", "moves", "style", "kids", "talk", "food", "pain", "you", "apps", "done"].includes(a) && ready;
  tabs.hidden = !tabbed; $$("a", tabs).forEach((t) => (t.getAttribute("href") === "#/" + (a === "style" || a === "kids" ? "moves" : a === "apps" ? "you" : a) ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
  if (a && a !== "start" && !ready) { location.replace("#/start"); return; }
  call.shut(true); call.show(tabbed && ["today", "moves", "you", "done"].includes(a)); scrollTo(0, 0);
  leave = { "": () => home(view), start: () => onboard(view, go), today: () => today(view, go), moves: () => (b ? move(view, b) : moves(view, go)), style: () => style(view, b), kids: () => kids(view), talk: () => chat(view, go), food: () => food(view, go), pain: () => pain(view, b, go), you: () => you(view, go), apps: () => apps(view, go), go: () => workout(view, go, b), done: () => done(view, go, x) }[a]?.() || null;
  if (leave === null) location.replace("#/");
  const T = { today: "Today", moves: "Train", style: "Train", kids: "Kids mode", talk: "Coach", food: "Food", pain: "Pain", you: "You", apps: "Watch and apps", go: "Workout" }; document.title = T[a] ? `${T[a]}: Ek Aur!` : "Ek Aur! The gym coach who won't buy your excuses";
  document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.body).backgroundColor;
}
addEventListener("hashchange", show);
let told = 0; addEventListener("trouble", (e) => { if (Date.now() - told > 20000) { told = Date.now(); toast(`${e.detail} The captions still work.`); } });
show();
if ("serviceWorker" in navigator && !sample) navigator.serviceWorker.register("/sw.js").catch(() => {});
