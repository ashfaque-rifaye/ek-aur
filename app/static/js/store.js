// Everything the app remembers lives in this browser. Nothing here is sent anywhere.
const KEY = "ek-aur";
const empty = () => ({ me: null, log: [], excuses: [], key: "" });
let data = empty();
try { data = { ...empty(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { /* private mode or damaged data: start fresh */ }

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* full or blocked: carry on for this visit */ } };
export const store = {
  get me() { return data.me; },
  get log() { return data.log; },
  get excuses() { return data.excuses; },
  get key() { return data.key; },
  setMe(me) { data.me = { ...data.me, ...me }; save(); },
  setKey(k) { data.key = k; save(); },
  addDay(x) { data.log = [...data.log, x].slice(-400); save(); },
  addExcuse(x) { data.excuses = [...data.excuses, x].slice(-200); save(); },
  use(all) { data = { ...empty(), ...all }; }, // for the demo: shown but never saved
  export() { return JSON.stringify(data, (k, v) => (k === "key" ? undefined : v), 1); },
  wipe() { data = empty(); try { localStorage.removeItem(KEY); } catch { /* nothing to remove */ } },
};
