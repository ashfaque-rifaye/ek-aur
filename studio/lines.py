"""Writes the coach's fixed lines in every language, and bakes the Hindi and English voices.

Hindi and English are written by hand. Sarvam Translate does the other eight. python studio/lines.py [--bake]
"""
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT))
from app import coach, voice
from sarvamai.errors import TooManyRequestsError

# {n} and {move} are filled in by the app. m / w: said by Arjun / said by Tara, where Hindi grammar differs.
LINES = {
    "hello": ("Hi! I'm {coach}. I count, you sweat. Excuses are welcome. They just don't work.", {"m": "हाय! मैं अर्जुन। गिनूँगा मैं, पसीना तुम्हारा। बहाने सुन लूँगा, मानूँगा नहीं।", "w": "हाय! मैं तारा। गिनूँगी मैं, पसीना तुम्हारा। बहाने सुन लूँगी, मानूँगी नहीं।"}),
    "frame": ("Step back a little. I want to see you head to toe.", "थोड़ा पीछे जाओ। सिर से पैर तक दिखना चाहिए।"),
    "frame_low": ("Put the phone on the floor, to your side, so I can see all of you.", "फ़ोन को बगल में, ज़मीन पर रखो, ताकि पूरा शरीर दिखे।"),
    "ready": ("Perfect, I can see you. Get ready!", "बढ़िया, दिख रहे हो। तैयार!"),
    "three": ("Three, two, one, go!", "तीन, दो, एक, शुरू!"),
    "half": ("Halfway there. Looking strong!", "आधा हो गया। ज़बरदस्त!"),
    "lasttwo": ("Last two!", "आख़िरी दो!"),
    "more": ("One more!", "एक और!"),
    "setdone": ("Set done! Breathe. Shake it out.", "सेट पूरा! साँस लो। हाथ पैर ढीले छोड़ो।"),
    "resume": ("Rest is over. Back to work!", "रेस्ट ख़त्म। वापस काम पर!"),
    "low": ("Go lower. I saw that.", "थोड़ा और नीचे। मैंने देख लिया।"),
    "knees": ("Push your knees out.", "घुटने बाहर की तरफ़ रखो।"),
    "chest": ("Chest up. Look ahead.", "छाती ऊपर। सामने देखो।"),
    "hips-low": ("Hips up. Make one straight line.", "कमर ऊपर। शरीर एक सीधी लाइन में।"),
    "hips-high": ("Bring your hips down a little.", "कमर थोड़ी नीचे लाओ।"),
    "feet": ("Jump your feet wider.", "पैर और चौड़े खोलो।"),
    "lost": ("Where did you go? Come back into the picture.", "कहाँ गए? कैमरे के सामने आओ।"),
    "quiet": ("Still there? Even one slow one counts.", "वहीं हो ना? धीरे से एक भी चलेगा।"),
    "win": ("That's the whole workout. I'm proud of you. Same time next time!", "पूरा वर्कआउट हो गया। आज दिल जीत लिया। अगली बार फिर मिलते हैं!"),
    "short": ("You showed up, and that counts. We finish it next time.", "आज आए, यही बड़ी बात है। अगली बार पूरा करेंगे।"),
    "comeback": ("Look who's back! We start light today.", "देखो कौन आया! आज हल्के से शुरू करते हैं।"),
    "rest": ("It's your rest day. Go stretch, drink water and brag a little.", "आज रेस्ट का दिन है। थोड़ा स्ट्रेच करो, पानी पियो, और थोड़ी शेख़ी मारो।"),
}
for k, (en, hi) in {
    "squat": ("Feet shoulder width apart. Sit back as if there is a chair, chest up, and push through your heels.", "पैर कंधे जितने खुले। जैसे कुर्सी पर बैठ रहे हो, वैसे पीछे बैठो। छाती ऊपर, और एड़ी से ज़ोर लगाकर उठो।"),
    "lunge": ("One big step forward. Drop the back knee towards the floor, keep your body tall, and come back. Then the other leg.", "एक बड़ा क़दम आगे। पीछे वाला घुटना ज़मीन की तरफ़ ले जाओ, शरीर सीधा, और वापस। फिर दूसरा पैर।"),
    "pushup": ("Hands under your shoulders, body in one straight line. Lower your chest, then push the floor away.", "हाथ कंधों के नीचे, शरीर एक सीधी लाइन में। छाती नीचे लाओ, फिर ज़मीन को धक्का दो।"),
    "bridge": ("Lie on your back with your knees bent. Lift your hips until your body is straight, squeeze, and lower slowly.", "पीठ के बल लेटो, घुटने मुड़े हुए। कमर उठाओ जब तक शरीर सीधा न हो जाए, रुको, और धीरे से नीचे।"),
    "jack": ("Jump your feet out and swing your arms up, then jump back in. Land softly.", "कूदकर पैर खोलो, हाथ ऊपर, फिर कूदकर वापस। धीरे से उतरना।"),
    "knees": ("Run on the spot and bring each knee up to hip height. Stay light on your feet.", "एक ही जगह दौड़ो, और हर घुटना कमर तक लाओ। पैर हल्के रखो।"),
    "plank": ("Elbows under your shoulders, body in one straight line. Squeeze your stomach and keep breathing.", "कोहनी कंधों के नीचे, शरीर एक सीधी लाइन में। पेट कसकर रखो, और साँस लेते रहो।"),
}.items():
    LINES["how_" + k] = (en, hi)


# the taps on the front page
HOME = [("मेरी डायरी में कल नाम का कोई दिन नहीं है। चलो, नीचे!", "arjun", "hi-IN"), ("हीरो बच जाएगा। तुम बस तीन और करो।", "tara", "hi-IN"), (coach.STOP["hi-IN"], "tara", "hi-IN")]


def line(key, lang, who):
    en, hi = LINES[key]
    en = en.replace("{coach}", coach.COACHES[who]["name"])
    if lang == "en-IN": return en
    if lang == "hi-IN": return hi[{"arjun": "m", "tara": "w"}[who]] if isinstance(hi, dict) else hi
    r = voice.client().text.translate(input=en, source_language_code="en-IN", target_language_code=lang, model="mayura:v1", mode="modern-colloquial",
                                      speaker_gender="Male" if who == "arjun" else "Female")
    return voice.tidy(r.translated_text)


def patient(fn, *a):
    for wait in (0, 4, 8, 16, 30, 30):
        time.sleep(wait)
        try: return fn(*a)
        except TooManyRequestsError: pass
    raise SystemExit("Sarvam is limiting requests. Run this again in a few minutes.")


def main():
    out = ROOT / "app/static/lines.json"
    old = json.loads(out.read_text(encoding="utf8")) if out.exists() else {}
    save = lambda: out.write_text(json.dumps(old, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    def put(l, k):
        for w in coach.COACHES:
            mine = old.setdefault(l, {}).setdefault(w, {})
            if k in mine and l not in ("hi-IN", "en-IN"): continue
            # only the greeting names the coach, so every other line is translated once
            mine[k] = old[l]["arjun"][k] if w == "tara" and k != "hello" and l not in ("hi-IN", "en-IN") else patient(line, k, l, w)
    for l in ("hi-IN", "en-IN"):
        for k in LINES: put(l, k)
    save()
    with ThreadPoolExecutor(2) as ex: list(ex.map(lambda x: put(*x), [(l, k) for l in coach.LANGS for k in LINES if l not in ("hi-IN", "en-IN")]))
    save(); print("lines", sum(len(v) for x in old.values() for v in x.values()), flush=True)
    if "--bake" in sys.argv:
        voice.BAKED.mkdir(exist_ok=True)
        jobs = [(t, w, l) for l in ("hi-IN", "en-IN") for w in coach.COACHES for t in [*old[l][w].values(), *map(str, range(1, 31)), coach.STOP[l]]] + HOME
        jobs = [j for j in jobs if not (voice.BAKED / voice.file_for(*j)).exists()]
        def bake(j): (voice.BAKED / voice.file_for(*j)).write_bytes(patient(voice.speak, *j))
        with ThreadPoolExecutor(3) as ex: list(ex.map(bake, jobs))
        print("baked", len(jobs))


if __name__ == "__main__": main()
