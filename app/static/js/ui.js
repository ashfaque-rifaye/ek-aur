import { Figure } from "./figure.js";
import { store } from "./store.js";
export const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" stroke="none"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22"/></svg>';
export const COACH = { arjun: { name: "Arjun", ground: "marigold" }, tara: { name: "Tara", ground: "pink" } };
export const LANGS = { "hi-IN": ["हिन्दी", "Hindi"], "en-IN": ["English", "English"], "ta-IN": ["தமிழ்", "Tamil"], "te-IN": ["తెలుగు", "Telugu"], "kn-IN": ["ಕನ್ನಡ", "Kannada"], "ml-IN": ["മലയാളം", "Malayalam"], "mr-IN": ["मराठी", "Marathi"], "bn-IN": ["বাংলা", "Bengali"], "gu-IN": ["ગુજરાતી", "Gujarati"], "pa-IN": ["ਪੰਜਾਬੀ", "Punjabi"] };
export const who = () => store.me?.coach || "arjun";
export const other = () => (who() === "arjun" ? "tara" : "arjun");
export const ground = () => COACH[who()].ground;
const HUES = { sky: ["#FFB21A", "#F2382C", "#FFF6E3", "#FF6FA3", "#12A594", "#8E5BD6"], marigold: ["#F2382C", "#12A594", "#FFF6E3", "#2B7BE4", "#FF6FA3", "#8E5BD6"], pink: ["#FFB21A", "#F2382C", "#FFF6E3", "#2B7BE4", "#12A594", "#8E5BD6"], teal: ["#FFB21A", "#F2382C", "#FFF6E3", "#FF6FA3", "#2B7BE4", "#8E5BD6"] };
export const hues = (g) => HUES[g] || undefined;
export const fig = (canvas, o = {}) => new Figure(canvas, { who: who(), ...o });
export function toast(t) { $(".toast")?.remove(); const d = Object.assign(document.createElement("div"), { className: "toast", textContent: t }); d.setAttribute("role", "status"); document.body.append(d); setTimeout(() => d.remove(), 5200); }
export const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
