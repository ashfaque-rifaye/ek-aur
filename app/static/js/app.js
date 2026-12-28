import { $, $$, toast } from "./ui.js";
import { store } from "./store.js";
import { day, back } from "./plan.js";
import { today, moves, move, chat, done, you } from "./screens.js";
import { onboard } from "./onboard.js";
import { workout } from "./workout.js";
import { home } from "./home.js";

const view = $("#view"), tabs = $("#tabs"); let leave = null, passed = null;
const sample = new URLSearchParams(location.search).has("sample");
if (sample) { // made-up history, shown but never saved
  const now = day(), mk = (ago, ...m) => ({ day: back(now, ago), at: Date.now() - ago * 864e5, pain: [], finished: true, moves: m.map(([id, d, t]) => ({ id, done: d, target: t, total: d * 2, best: d })) });
  store.use({ me: { coach: store.me?.coach || "tara", lang: store.me?.lang || "hi-IN", name: "Riya", goal: "strong", level: 1, days: [0, 1, 2, 3, 4, 5, 6].filter((d) => d !== (new Date().getDay() + 1) % 7), sore: [], ready: true },
    log: [mk(6, ["squat", 8, 8], ["pushup", 3, 4], ["bridge", 8, 8]), mk(5, ["lunge", 6, 6], ["plank", 15, 15]), mk(4, ["squat", 9, 9], ["bridge", 9, 9]), mk(3, ["squat", 10, 10], ["pushup", 4, 4], ["plank", 20, 20]), mk(2, ["lunge", 7, 7], ["pushup", 5, 5]), mk(1, ["squat", 11, 11], ["bridge", 10, 10], ["pushup", 5, 6])],
    excuses: [["कल से पक्का", "later", "squat", true], ["ऑफिस का कॉल आ रहा है", "busy", "pushup", true], ["बस अब नहीं होगा", "tired", "plank", false], ["मन नहीं है यार", "bored", "lunge", true]].map(([text, kind, m, won], i) => ({ at: Date.now() - (5 - i) * 864e5, text, kind, move: m, won })) });
  document.body.insertAdjacentHTML("beforeend", '<p class="sample">Made-up data. Nothing here is saved. <a href="/">Leave</a></p>'); document.documentElement.classList.add("sampled");
}
export function go(path, data) { passed = data; if (location.hash === "#" + path) show(); else location.hash = "#" + path; }

function show() {
  const [, a = "", b] = (location.hash.slice(1) || "/").split("/");
  leave?.(); leave = null; const x = passed; passed = null;
  const ready = store.me?.ready, tabbed = ["today", "moves", "talk", "you", "done"].includes(a) && ready;
  tabs.hidden = !tabbed; $$("a", tabs).forEach((t) => (t.getAttribute("href") === "#/" + a ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
  if (a && a !== "start" && !ready) { location.replace("#/start"); return; }
  scrollTo(0, 0);
  leave = { "": () => home(view), start: () => onboard(view, go), today: () => today(view), moves: () => (b ? move(view, b) : moves(view)), talk: () => chat(view), you: () => you(view, go), go: () => workout(view, go, b), done: () => done(view, go, x) }[a]?.() || null;
  if (leave === null) location.replace("#/");
  document.title = { today: "Today", moves: "Moves", talk: "Talk", you: "You", go: "Workout" }[a] ? `${{ today: "Today", moves: "Moves", talk: "Talk", you: "You", go: "Workout" }[a]}: Ek Aur!` : "Ek Aur! The gym coach who won't buy your excuses";
  document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.body).backgroundColor;
}
addEventListener("hashchange", show);
let told = 0; addEventListener("trouble", (e) => { if (Date.now() - told > 20000) { told = Date.now(); toast(`${e.detail} The captions still work.`); } });
show();
if ("serviceWorker" in navigator && !sample) navigator.serviceWorker.register("/sw.js").catch(() => {});
