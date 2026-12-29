// Live heart rate from any watch or chest strap that shares it over standard Bluetooth. It stays in this page.
export const heart = { bpm: 0, at: 0, name: "", device: null, samples: [], start: 0, on: new Set() };
export const canPair = () => !!navigator.bluetooth;
export const beating = () => !!heart.device && Date.now() - heart.at < 8000 && heart.bpm > 0;

// The standard heart rate message: the first bit says whether the number takes one byte or two.
export function read(d) { return d.getUint8(0) & 1 ? d.getUint16(1, true) : d.getUint8(1); }
const tell = () => heart.on.forEach((f) => f(heart));
function beat(e) {
  const b = read(e.target.value); if (b < 30 || b > 240) return; // no contact with the skin
  heart.bpm = b; heart.at = Date.now(); if (heart.start) { const t = (heart.at - heart.start) / 1000; if (t - (heart.samples.at(-1)?.[0] ?? -9) >= 2) heart.samples.push([t, b]); } tell();
}
async function listen(device) {
  const s = await device.gatt.connect(), c = await (await s.getPrimaryService("heart_rate")).getCharacteristic("heart_rate_measurement");
  c.addEventListener("characteristicvaluechanged", beat); await c.startNotifications(); heart.device = device; heart.name = device.name || "Heart monitor"; tell();
}
export async function pair() {
  const d = await navigator.bluetooth.requestDevice({ filters: [{ services: ["heart_rate"] }] });
  d.addEventListener("gattserverdisconnected", async () => { if (heart.device !== d) return; heart.bpm = 0; tell(); for (const w of [1, 3, 8]) { await new Promise((r) => setTimeout(r, w * 1000)); if (heart.device !== d) return; try { await listen(d); return; } catch { /* out of range: try again */ } } heart.device = null; tell(); });
  await listen(d); return heart.name;
}
export function unpair() { const d = heart.device; heart.device = null; heart.bpm = 0; heart.name = ""; d?.gatt?.disconnect(); tell(); }
export function begin() { heart.samples = []; heart.start = Date.now(); }
export function end() { const s = heart.samples; heart.start = 0; heart.samples = []; return s; }
