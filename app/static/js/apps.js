// Reads the files other fitness apps let people download, and writes a workout file those apps can take in.
// Everything happens in the browser. Files are never uploaded.
const KIND = [[/run|jog/i, "Run"], [/walk/i, "Walk"], [/hik/i, "Hike"], [/cycl|bik|ride/i, "Ride"], [/swim/i, "Swim"], [/yoga/i, "Yoga"], [/pilates/i, "Pilates"], [/danc/i, "Dance"], [/strength|weight|functional|traditional|workout|training/i, "Workout"], [/cricket/i, "Cricket"], [/badminton/i, "Badminton"], [/football|soccer/i, "Football"]];
export const kind = (s = "") => KIND.find(([r]) => r.test(s))?.[1] || "Activity";
const pad = (n) => String(n).padStart(2, "0"), local = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const num = (s) => { const n = parseFloat(String(s ?? "").replace(/,/g, "")); return Number.isFinite(n) ? n : 0; };
const secs = (s) => (/:/.test(s) ? String(s).split(":").reduce((a, b) => a * 60 + num(b), 0) : num(s));
const make = (from, when, o) => { const d = new Date(when); if (isNaN(d)) return null; const mins = Math.round(o.secs / 60); return mins < 1 || mins > 1440 ? null : { from, at: d.getTime(), day: local(d), kind: kind(o.kind), mins, ...(o.km > 0.05 ? { km: Math.round(o.km * 100) / 100 } : {}), ...(o.hr > 30 ? { hr: Math.round(o.hr) } : {}), ...(o.kcal > 0 ? { kcal: Math.round(o.kcal) } : {}) }; };

export function csv(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === ",") { row.push(cell); cell = ""; } else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; } else cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); } return rows;
}
// Strava's activities.csv and Garmin Connect's Activities.csv
export function table(text) {
  const [head = [], ...rows] = csv(text.replace(/^\uFEFF/, "")), at = (...names) => { for (const n of names) { const i = head.findIndex((h) => h.trim().toLowerCase() === n); if (i >= 0) return i; } return -1; };
  const strava = at("activity date") >= 0, d = at("activity date", "date"), t = at("activity type"), s = at("moving time", "elapsed time", "time"), km = at("distance"), hr = at("average heart rate", "avg hr"), cal = at("calories");
  if (d < 0 || t < 0 || s < 0) return [];
  return rows.filter((r) => r.length > 3).map((r) => make(strava ? "Strava" : "Garmin", strava ? r[d] + " UTC" : r[d].replace(" ", "T"), { kind: r[t], secs: secs(r[s]), km: num(r[km]), hr: num(r[hr]), kcal: num(r[cal]) })).filter(Boolean);
}
const tag = (s, n) => s.match(new RegExp(`<${n}[^>]*>([^<]*)</${n}>`))?.[1], every = (s, n) => [...s.matchAll(new RegExp(`<${n}[^>]*>([^<]*)</${n}>`, "g"))].map((m) => m[1]);
export function tcx(text) {
  return [...text.matchAll(/<Activity\b[^>]*Sport="([^"]*)"[^>]*>([\s\S]*?)<\/Activity>/g)].map(([, sport, b]) => { const laps = b.split(/<Lap\b/).slice(1), beats = laps.map((l) => num(l.match(/<AverageHeartRateBpm[^>]*>\s*<Value>(\d+)/)?.[1])).filter(Boolean); return make("File", tag(b, "Id") || b.match(/StartTime="([^"]+)"/)?.[1], { kind: sport, secs: laps.reduce((a, l) => a + num(tag(l, "TotalTimeSeconds")), 0), km: laps.reduce((a, l) => a + num(tag(l, "DistanceMeters")), 0) / 1000, hr: beats.length ? beats.reduce((a, c) => a + c, 0) / beats.length : 0, kcal: laps.reduce((a, l) => a + num(tag(l, "Calories")), 0) }); }).filter(Boolean);
}
const far = (a, b) => { const r = Math.PI / 180, x = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
export function gpx(text) {
  return [...text.matchAll(/<trk>([\s\S]*?)<\/trk>/g)].map(([, b]) => { const p = [...b.matchAll(/<trkpt\b([^>]*)>/g)].map(([, a]) => [num(a.match(/lat="([^"]+)"/)?.[1]), num(a.match(/lon="([^"]+)"/)?.[1])]), t = every(b, "time"), hr = every(b, "(?:\\w+:)?hr").map(num); return t.length > 1 ? make("File", t[0], { kind: tag(b, "type") || tag(b, "name"), secs: (Date.parse(t.at(-1)) - Date.parse(t[0])) / 1000, km: p.slice(1).reduce((s, x, i) => s + far(p[i], x), 0), hr: hr.length ? hr.reduce((a, c) => a + c, 0) / hr.length : 0, kcal: 0 }) : null; }).filter(Boolean);
}
// Apple Health's export can be hundreds of megabytes, so it is read piece by piece and only the last few weeks are kept.
export class Apple {
  constructor(since) { this.since = since; this.rest = ""; this.acts = []; this.step = {}; this.calm = {}; }
  feed(text) {
    const s = this.rest + text, cut = s.lastIndexOf("<"); this.rest = s.slice(Math.max(0, cut)); const a = (t, n) => t.match(new RegExp(`\\b${n}="([^"]*)"`))?.[1] || "";
    for (const [t] of s.slice(0, cut).matchAll(/<(?:Workout|Record)\s[^>]*>/g)) {
      const from = a(t, "startDate"), day = from.slice(0, 10); if (day < this.since) continue;
      if (t.startsWith("<Workout")) { const x = make("Apple Health", from.replace(" ", "T").replace(" ", "").replace(/(\d\d)$/, ":$1"), { kind: a(t, "workoutActivityType").replace("HKWorkoutActivityType", ""), secs: num(a(t, "duration")) * (a(t, "durationUnit") === "s" ? 1 : a(t, "durationUnit") === "hr" ? 3600 : 60), km: num(a(t, "totalDistance")) * (a(t, "totalDistanceUnit") === "mi" ? 1.609 : 1), kcal: num(a(t, "totalEnergyBurned")) }); if (x) this.acts.push({ ...x, day }); }
      else if (t.includes("HKQuantityTypeIdentifierStepCount")) { const src = a(t, "sourceName"), d = (this.step[day] ||= {}); d[src] = (d[src] || 0) + num(a(t, "value")); }
      else if (t.includes("HKQuantityTypeIdentifierRestingHeartRate")) this.calm[day] = Math.round(num(a(t, "value")));
    }
  }
  end() { this.feed("<"); return { acts: this.acts, steps: Object.fromEntries(Object.entries(this.step).map(([d, s]) => [d, Math.round(Math.max(...Object.values(s)))])), calm: this.calm }; } // a phone and a watch both count the same steps: take the higher, never the sum
}
// Finds one file inside a zip without unpacking the rest
async function inside(file, want) {
  const tail = new DataView(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer()); let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return null;
  const size = tail.getUint32(e + 12, true), from = tail.getUint32(e + 16, true), dir = await file.slice(from, from + size).arrayBuffer(), v = new DataView(dir);
  for (let p = 0; p + 46 <= v.byteLength && v.getUint32(p, true) === 0x02014b50; ) {
    const n = v.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(dir, p + 46, n));
    if (want.test(name)) { const at = v.getUint32(p + 42, true), h = new DataView(await file.slice(at, at + 30).arrayBuffer()), go = at + 30 + h.getUint16(26, true) + h.getUint16(28, true), body = file.slice(go, go + v.getUint32(p + 20, true)); return { name, stream: v.getUint16(p + 10, true) ? body.stream().pipeThrough(new DecompressionStream("deflate-raw")) : body.stream() }; }
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return null;
}
export async function open(file, since) {
  let name = file.name.toLowerCase(), stream = file.stream();
  if (name.endsWith(".zip")) { const f = (await inside(file, /(^|\/)(export\.xml|activities\.csv)$/i)) || (await inside(file, /\.(tcx|gpx)$/i)); // the full list first: these zips also hold a file for every route
 if (!f) throw new Error("I found no workouts in that zip."); name = f.name.toLowerCase(); stream = f.stream; }
  const text = stream.pipeThrough(new TextDecoderStream()).getReader();
  if (name.endsWith(".xml")) { const a = new Apple(since); for (;;) { const { done, value } = await text.read(); if (done) break; a.feed(value); } return a.end(); }
  if (!/\.(csv|tcx|gpx)$/.test(name)) throw new Error("I can read .zip, .csv, .tcx, .gpx and Apple's export.xml.");
  let all = ""; for (;;) { const { done, value } = await text.read(); if (done) break; all += value; if (all.length > 6e7) throw new Error("That file is too big for me."); }
  return { acts: (name.endsWith(".csv") ? table(all) : name.endsWith(".tcx") ? tcx(all) : gpx(all)).filter((x) => x.day >= since), steps: {}, calm: {} };
}
const xml = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
// One workout as a TCX file, for Strava, Garmin Connect and most others
export function write(x, kcal, note) {
  const total = Math.max(60, (x.mins || 1) * 60), start = x.at - total * 1000, iso = (s) => new Date(start + s * 1000).toISOString().replace(/\.\d+Z/, "Z"), pts = x.hr?.line?.length ? x.hr.line : [[0], [total]];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="Other"><Id>${iso(0)}</Id><Lap StartTime="${iso(0)}"><TotalTimeSeconds>${total}</TotalTimeSeconds><DistanceMeters>0</DistanceMeters><Calories>${Math.round(kcal)}</Calories>${x.hr ? `<AverageHeartRateBpm><Value>${x.hr.avg}</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>${x.hr.max}</Value></MaximumHeartRateBpm>` : ""}<Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod><Track>${pts.map(([t, b]) => `<Trackpoint><Time>${iso(t)}</Time>${b ? `<HeartRateBpm><Value>${b}</Value></HeartRateBpm>` : ""}</Trackpoint>`).join("")}</Track></Lap><Notes>${xml(note)}</Notes></Activity></Activities></TrainingCenterDatabase>`;
}
