// Everything the app remembers lives in this browser. Nothing here is sent anywhere.
const KEY = "ek-aur";
const empty = () => ({ me: null, log: [], excuses: [], key: "", water: {}, food: [], pains: [], moods: {}, swaps: {}, weight: [], mine: [], seen: [], stars: 0, outside: [], steps: {}, calm: {} });
const keep = (o, n) => Object.fromEntries(Object.entries(o).sort().slice(-n));
let data = empty();
try { data = { ...empty(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { /* private mode or damaged data: start fresh */ }

let demo = false; // the made-up sample: it must never touch what a real person has saved
const save = () => { if (demo) return; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* full or blocked: carry on for this visit */ } };
export const store = {
  get me() { return data.me; },
  get log() { return data.log; },
  get excuses() { return data.excuses; },
  get key() { return data.key; },
  setMe(me) { data.me = { ...data.me, ...me }; save(); },
  setKey(k) { data.key = k; save(); },
  addDay(x) { data.log = [...data.log, x].slice(-400); save(); },
  addExcuse(x) { data.excuses = [...data.excuses, x].slice(-200); save(); },
  // water, food, mood, swaps and weight are kept by day
  water(d) { return data.water[d] || 0; },
  setWater(d, n) { data.water = keep({ ...data.water, [d]: Math.max(0, Math.min(20, n)) }, 200); save(); },
  food(d) { return data.food.filter((x) => x.day === d); },
  get meals() { return data.food; },
  addFood(x) { data.food = [...data.food, x].slice(-600); save(); },
  dropFood(at) { data.food = data.food.filter((x) => x.at !== at); save(); },
  mood(d) { return data.moods[d] || ""; },
  setMood(d, m) { data.moods = keep({ ...data.moods, [d]: m }, 200); save(); },
  swaps(d) { return data.swaps[d] || {}; },
  setSwap(d, from, to) { data.swaps = keep({ ...data.swaps, [d]: { ...data.swaps[d], [from]: to } }, 14); save(); },
  get pains() { return data.pains; },
  // watch: it hurts today and the coach asks again tomorrow. Without it, the plan rests that part.
  setPain(place, d, gone = false, watch = false) { const old = data.pains.find((p) => p.place === place && !p.gone); if (old) { const keep = watch && old.watch; Object.assign(old, { last: d, gone }); if (keep) old.watch = true; else if (!watch) delete old.watch; } else data.pains = [...data.pains, { place, first: d, last: d, gone, ...(watch ? { watch } : {}) }].slice(-60); save(); },
  get weight() { return data.weight; },
  addWeight(d, kg) { data.weight = [...data.weight.filter((x) => x.day !== d), { day: d, kg }].sort((a, b) => (a.day < b.day ? -1 : 1)).slice(-400); save(); },
  get mine() { return data.mine; },
  setMine(list) { data.mine = list.slice(-12); save(); },
  get stars() { return data.stars || 0; },
  addStars(n) { data.stars = (data.stars || 0) + n; save(); },
  // what other fitness apps know: activities, steps and resting heart rate by day. Never sent to the coach's voice.
  get outside() { return data.outside; },
  get steps() { return data.steps; },
  get calm() { return data.calm; },
  addOutside({ acts, steps = {}, calm = {} }) { const has = new Set(data.outside.map((x) => Math.round(x.at / 6e4))), fresh = acts.filter((x) => { const k = Math.round(x.at / 6e4); return !has.has(k) && has.add(k); }); data.outside = [...data.outside, ...fresh].sort((a, b) => a.at - b.at).slice(-300); data.steps = keep({ ...data.steps, ...steps }, 120); data.calm = keep({ ...data.calm, ...calm }, 120); save(); return fresh.length; },
  dropOutside() { data.outside = []; data.steps = {}; data.calm = {}; save(); },
  get seen() { return data.seen; },
  setSeen(l) { data.seen = l; save(); },
  use(all) { demo = true; data = { ...empty(), key: data.key, ...all }; }, // for the sample: shown but never saved
  export() { return JSON.stringify(data, (k, v) => (k === "key" ? undefined : v), 1); },
  wipe() { data = empty(); if (demo) return; try { localStorage.removeItem(KEY); } catch { /* nothing to remove */ } },
};
