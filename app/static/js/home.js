// The front page. Scrolling makes the coach squat, and every rep adds a layer.
import { $, $$, fig, hues } from "./ui.js";
import { store } from "./store.js";
import { calm, warm, LAYERS } from "./figure.js";
import { MOVE } from "./plan.js";
import { say, wake, voice, hush, lines } from "./sound.js";

const GROUND = ["#0C0A10", "#FFB21A", "#FF6FA3", "#12A594", "#F2382C", "#0C0A10"], LIGHT = ["#FFF6E3", "#0C0A10", "#0C0A10", "#0C0A10", "#FFF6E3", "#FFF6E3"];
const EXCUSES = [
  ["arjun", "marigold", "कल से पक्का।", "From tomorrow, promise.", "मेरी डायरी में कल नाम का कोई दिन नहीं है। चलो, नीचे!", "There is no day called tomorrow in my diary. Down you go!"],
  ["tara", "pink", "बस एक episode बाक़ी है।", "Just one episode left.", "हीरो बच जाएगा। तुम बस तीन और करो।", "The hero survives. You just do three more."],
  ["tara", "teal", "घुटने में दर्द है।", "My knee hurts.", "रुको, बस! दर्द में कोई exercise नहीं। आराम से बैठ जाओ। दर्द बना रहे, तो डॉक्टर को दिखाना।", "Stop right there. No exercise through pain. Sit down and rest."],
];

export function home(view) {
  document.body.className = "dark"; const back = store.me?.ready;
  const cta = `<a class="btn" href="#/${back ? "today" : "start"}">${back ? "Back to it" : "Start sweating"}</a>`;
  view.innerHTML = `<div class="home">
  <header class="hbar"><a href="#/" class="mark">Ek Aur!</a><a class="btn small" href="#/${back ? "today" : "start"}">${back ? "Open" : "Start"}</a></header>
  <section class="reel"><div class="pin"><div class="word" id="word" aria-hidden="true"></div><canvas id="hero" aria-hidden="true"></canvas>
    <h1 class="sr">Ek Aur! One more rep, with a coach who won't buy your excuses</h1>
    <div class="lines"><p data-a="-1" data-b=".45">Means “one more”.<br>Your coach says it a lot.</p><p data-a=".6" data-b="1.9">Your phone watches.<br>Your coach counts.</p><p data-a="2" data-b="3.4">Every rep<br>leaves a layer.</p><p data-a="3.5" data-b="99">Now you.</p></div><div class="cta">${cta}</div></div></section>
  <section class="said dark"><h2 class="big stack">Say your excuse out loud.</h2><p class="lede">Mid-squat, in your own language. The coach hears it, judges it and answers. Tap one.</p>
    <div class="trio">${EXCUSES.map(([w, g, a, b], i) => `<button type="button" class="${g}" data-i="${i}"><canvas></canvas><span class="q"><b lang="hi">“${a}”</b><small>${b}</small></span><span class="r" hidden></span></button>`).join("")}</div></section>
  <section class="pink see"><div><h2 class="big stack">It sees your knees.</h2><p class="lede">Your camera is the coach's eyes. When something slips, that part lights up, the coach says it out loud and shows you the right way. Fix it and you hear about that too.</p></div><div class="duo"><figure><figcaption class="fix">Knees out</figcaption><canvas data-still="squat-wrong" data-who="arjun"></canvas></figure><figure><figcaption class="fix ok">That's it!</figcaption><canvas data-loop="squat" data-who="arjun" data-g="pink"></canvas></figure></div></section>
  <section class="cream wall"><h2 class="big stack">Thirty-six moves. Zero equipment.</h2><p class="lede">Seven styles, each from day one to no mercy. Four programs, five quick ones, or make your own.</p><div class="strip" tabindex="0" aria-label="Some of the moves">${[["sidelunge", "arjun", "marigold"], ["punch", "tara", "pink"], ["warrior", "arjun", "teal"], ["jack", "tara", "dark"], ["pushup", "tara", "marigold"], ["crosscrunch", "arjun", "pink"], ["cobra", "tara", "teal"], ["jumpsquat", "arjun", "dark"]].map(([m, w, g]) => `<a class="${g}" href="${back ? "#/moves/" + m : "#/start"}"><b>${MOVE[m].name}</b><canvas data-loop="${m}" data-who="${w}" data-g="${g}"></canvas></a>`).join("")}</div></section>
  <section class="teal wall ways"><h2 class="big stack">Your first squat, or your thousandth.</h2><p class="lede">Strength, cardio, boxing, yoga, Pilates, stretching, and a gentle one for stiff knees. Every style starts easy and ends hard.</p><div class="steps">${[["Beginner", "tree", "arjun", "marigold", "Hold a tree for ten seconds"], ["Intermediate", "hundred", "tara", "pink", "Thirty seconds of the hundred"], ["Advanced", "teaser", "arjun", "dark", "Two rounds, with the teaser"]].map(([t, m, w, g, a]) => `<div class="${g}"><b>${t}</b><small>${a}</small><canvas data-loop="${m}" data-who="${w}" data-g="${g}"></canvas></div>`).join("")}</div></section>
  <section class="sky plan little"><div><h2 class="big stack">Kids get their own coach.</h2><p class="lede">Mini hops like a frog and stands like a flamingo. They copy, and collect stars. No calories, no weight, no scolding.</p></div><canvas data-loop="star" data-who="mini" data-g="sky"></canvas></section>
  <section class="cream rules"><h2 class="big stack">Three excuses. Then you rest.</h2><ol><li><b>First one</b><span>No mercy. Keep going.</span></li><li><b>Second one</b><span>Fine, a deal: three more.</span></li><li><b>Third one</b><span>You tried. Rest, properly.</span></li><li><b>Pain</b><span>Everything stops. That part is left alone for three days.</span></li></ol></section>
  <section class="marigold plan"><div><h2 class="big stack">Finish today, get one more tomorrow.</h2><p class="lede">Hit your number and it grows by one. Miss it and it drops. Vanish for a week and you come back lighter. You always see why.</p></div><canvas data-loop="lunge" data-who="tara" data-g="marigold"></canvas></section>
  <section class="dark rules day"><h2 class="big stack">Yours for the other 23 hours too.</h2><p class="lede">Tap the coach on any page and just talk.</p><ol>${[["“Make today lighter.”", "Done, before you finish yawning."], ["“I ate two rotis and dal.”", "Written down, with a rough protein count."], ["“My knee hurts.”", "Those moves leave your plan, and the coach asks again tomorrow."], ["“How am I doing?”", "An honest answer, from your own numbers."]].map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ol></section>
  <section class="teal langs"><h2 class="big stack">Shouts in ten languages.</h2><p class="tongues">${["एक और!", "One more!", "இன்னும் ஒண்ணு!", "ఇంకొకటి!", "ಇನ್ನೊಂದು!", "ഒന്നുകൂടി!", "आणखी एक!", "আর একটা!", "હજી એક!", "ਇੱਕ ਹੋਰ!"].map((t) => `<span>${t}</span>`).join("")}</p></section>
  <section class="dark built"><h2 class="big">Four Sarvam models, one coach.</h2><dl><div><dt>Saaras</dt><dd>Hears you, even out of breath.</dd></div><div><dt>Prism</dt><dd>Judges it: an excuse, a request, your lunch, or real pain.</dd></div><div><dt>Sarvam 105B</dt><dd>Finds the words, and guesses the protein.</dd></div><div><dt>Bulbul</dt><dd>Is the voice of Arjun and Tara.</dd></div></dl><p class="lede">How many more to ask for, and when to stop, are fixed rules in ordinary code. The camera picture is read on your phone and never leaves it.</p></section>
  <section class="pink last"><canvas data-loop="jack" data-who="arjun" data-g="pink"></canvas><div><h2 class="giant stack">Ek aur?</h2>${cta}<p style="margin-top:26px"><a class="link" href="?sample=1#/you">Look around with made-up data</a></p></div></section>
  </div>`;
  const hero = fig($("#hero", view), { who: "arjun", layers: 0, spread: 0.06 }), word = $("#word", view), pin = $(".pin", view), reel = $(".reel", view), texts = $$(".lines p", view), bar = $(".hbar", view);
  warm("arjun", "squat"); hero.at("squat", 0);
  const loops = $$("[data-loop]", view).map((c) => [c, fig(c, { who: c.dataset.who, colours: hues(c.dataset.g), layers: 5, spread: 0.05 })]);
  const eye = new IntersectionObserver((es) => es.forEach((e) => { const f = loops.find(([c]) => c === e.target)[1]; if (e.isIntersecting) f.loop(e.target.dataset.loop); else f.play = null; }), { rootMargin: "100px" });
  loops.forEach(([c]) => eye.observe(c));
  const stills = $$("[data-still]", view).map((c) => { const f = fig(c, { who: c.dataset.who, colours: ["#F2382C"], layers: 3 }); f.still(c.dataset.still); return f; });
  const faces = $$(".trio button", view).map((b, i) => { const [w, g] = EXCUSES[i], f = fig($("canvas", b), { who: w, colours: hues(g), layers: 3 }); f.mood = i === 2 ? "care" : "smirk"; f.still("face-" + f.mood);
    b.onclick = () => { wake(); hush(); $$(".trio .r", view).forEach((r) => (r.hidden = true)); faces.forEach((x) => x.talk(0)); const r = $(".r", b); r.hidden = false; r.innerHTML = `<b lang="hi">${EXCUSES[i][4]}</b><small>${EXCUSES[i][5]}</small>`; voice.onlevel = (l) => f.talk(l); say(EXCUSES[i][4], { now: true, who: w, lang: "hi-IN" }); }; return f; });
  let y = null, old = "", live = true;
  const frame = () => {
    if (!live) return; requestAnimationFrame(frame);
    const goal = Math.max(0, scrollY - reel.offsetTop) / innerHeight; y = y === null || calm ? goal : y + (goal - y) * 0.16;
    if (goal > reel.offsetHeight / innerHeight + 0.2) return;
    const t = Math.max(0, y - 0.35) / 0.7, reps = Math.min(5, Math.floor(t + 0.02)), part = t >= 5 ? 0 : t % 1; // one squat per .7 screens
    hero.layers = reps; hero.at("squat", 0.5 - 0.5 * Math.cos(part * Math.PI * 2)); if (hero.was !== reps) { hero.was = reps; hero.draw(); }
    const label = t < 0.35 ? "EK AUR!" : String(Math.min(5, reps + (reps < 5 && part > 0.5 ? 1 : 0)) || 1), n = label === "EK AUR!" ? 6 : +label;
    if (label !== old) { old = label; word.textContent = label; word.classList.toggle("n", label !== "EK AUR!"); const g = label === "EK AUR!" ? 0 : +label; pin.style.background = GROUND[g]; hero.colours = LAYERS.filter((c) => c !== GROUND[g]); hero.draw(); pin.style.setProperty("--fg", LIGHT[g]); pin.style.setProperty("--bg", GROUND[g]); word.style.color = LIGHT[g];
      const hue = LAYERS.filter((c) => c !== GROUND[g]); word.style.textShadow = Array.from({ length: n }, (_, i) => `${-(i + 1) * 0.024}em ${-(i + 1) * 0.024}em 0 ${hue[i % hue.length]}`).join(","); }
    texts.forEach((p) => p.classList.toggle("on", y >= +p.dataset.a && y < +p.dataset.b)); bar.style.color = y < reel.offsetHeight / innerHeight - 1.05 ? pin.style.getPropertyValue("--fg") : "";
  };
  requestAnimationFrame(frame);
  return () => { live = false; eye.disconnect(); voice.onlevel = null; hush(); [hero, ...stills, ...faces, ...loops.map(([, f]) => f)].forEach((f) => f.stop()); };
}
