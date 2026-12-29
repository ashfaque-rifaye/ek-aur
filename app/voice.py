"""Everything that talks to Sarvam: Bulbul speaks, Saaras listens, Prism judges, 105B finds the words."""
import base64
import hashlib
import io
import json
import os
import re
import time
from functools import lru_cache
from pathlib import Path

from sarvamai import SarvamAI

from . import coach

ROOT = Path(__file__).resolve().parents[1]
CACHE = (Path("/tmp") if os.environ.get("VERCEL") else ROOT / ".cache") / "voice"  # Vercel only lets the app write to /tmp
BAKED = Path(__file__).parent / "static" / "voice"
TTS, STT, JUDGE, CHAT = "bulbul:v4-flash", "saaras:v4", "sarvam-prism", "sarvam-105b-conversations"


def key_from_env():
    k = os.environ.get("SARVAM_API_KEY", "").strip()
    for p in (ROOT / ".env", ROOT.parent / ".env"):
        if not k and p.exists():
            for line in p.read_text(encoding="utf8").splitlines():
                if line.startswith("SARVAM_API_KEY="):
                    k = line.split("=", 1)[1].strip()
    return k


def client(key=None):
    k = key or key_from_env()
    if not k:
        raise LookupError("no key")
    return _client(k)


@lru_cache(maxsize=8)
def _client(k):
    """Kept open between requests: a fresh connection adds seconds to every reply."""
    return SarvamAI(api_subscription_key=k, timeout=25)


def note(product, amount):
    CACHE.mkdir(parents=True, exist_ok=True)
    with open(CACHE.parent / "usage.jsonl", "a", encoding="utf8") as f:
        f.write(json.dumps({"at": round(time.time()), "product": product, "amount": amount}) + "\n")


def file_for(text, who, lang):
    return hashlib.sha256(f"{TTS}|{who}|{lang}|{text}".encode()).hexdigest()[:20] + ".mp3"


def speak(text, who, lang, key=None):
    """Returns mp3 bytes. A line already spoken is never paid for twice."""
    name = file_for(text, who, lang)
    for folder in (BAKED, CACHE):
        if (folder / name).exists():
            return (folder / name).read_bytes()
    c = coach.COACHES[who]
    r = client(key).text_to_speech.convert(text=text, language_code=lang, model=TTS, speaker=c["voice_en"] if lang == "en-IN" else c["voice"], pace=c["pace"], output_audio_codec="mp3", speech_sample_rate=24000)
    audio = base64.b64decode(r.audios[0])
    CACHE.mkdir(parents=True, exist_ok=True)
    (CACHE / name).write_bytes(audio)
    note("bulbul", len(text))
    return audio


def listen(audio, mime, lang, key=None):
    ext = {"audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "mp4", "audio/wav": "wav", "audio/mpeg": "mp3"}.get(mime.split(";")[0], "webm")
    r = client(key).speech_to_text.transcribe(file=(f"a.{ext}", io.BytesIO(audio), mime.split(";")[0]), model=STT, language_code=lang)
    note("saaras", 1)
    return (r.transcript or "").strip()


BLOCK = {"hi-IN": 0x900, "mr-IN": 0x900, "bn-IN": 0x980, "pa-IN": 0xA00, "gu-IN": 0xA80, "ta-IN": 0xB80, "te-IN": 0xC00, "kn-IN": 0xC80, "ml-IN": 0xD00}


def one_script(text, lang):
    """Now and then a letter arrives from a neighbouring script. Indian scripts share one layout in Unicode, so it can be moved across."""
    home = BLOCK.get(lang)
    if home is None:
        return text
    return "".join(chr(home + (ord(c) - 0x900) % 0x80) if 0x900 <= ord(c) < 0xD80 and c not in "।॥" and not home <= ord(c) < home + 0x80 else c for c in text)


def tidy(text, limit=240):
    """Only what should be said aloud."""
    text = re.sub(r"\([^)]*\)|\[[^\]]*\]|\*[^*]*\*", " ", text)
    text = re.sub(r"[*_#`\"“”]", "", text)
    text = re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > limit:
        cut = max(text.rfind(m, 0, limit) for m in ".!?।")
        text = text[:cut + 1] if cut > 40 else text[:limit].rsplit(" ", 1)[0]
    return text


def answer(text, who, lang, name="", move="", done=0, target=0, excuses=0, past=(), key=None):
    """Judge what was said, decide by rule, then let the coach put it into words."""
    c = client(key)
    a = c.decisions.create(model=JUDGE, state={"exercise": move or "none", "person_says": text}, questions=coach.QUESTIONS).answers
    note("prism", 1)
    kind, sure, hurt = a["kind"].choice, round(a["kind"].confidence, 2), a["pain"].noul
    hurts = coach.pain(text, hurt)
    step = coach.decide(kind, hurts, excuses, max(0, target - done))
    out = {"heard": text, "kind": "pain" if hurts else kind, "sure": sure, **step}
    if hurts:  # fixed wording, never improvised
        return {**out, "say": coach.STOP[lang]}
    if move:
        order = coach.ORDERS[step["do"]].format(more=step["more"])
    else:
        order = "Say kindly that you understand, make them smile, and invite them to start today's workout with something small." if kind in ("tired", "busy", "bored", "later", "quit") else "Answer what they said, warmly and usefully."
    r = c.chat.completions(model=CHAT, max_tokens=140, temperature=.7, messages=[
        {"role": "system", "content": coach.prompt(who, lang, name, move, done, target, order, list(past), chatting=not move)}, {"role": "user", "content": text}])
    note("105b", 1)
    return {**out, "say": one_script(tidy(r.choices[0].message.content or ""), lang)}


def meal(text, key=None):
    """What was eaten, as a short list with rough numbers. Anything odd is dropped, never guessed at."""
    r = client(key).chat.completions(model=CHAT, max_tokens=500, temperature=.1, messages=[{"role": "system", "content": coach.FOOD}, {"role": "user", "content": text}])
    note("105b", 1)
    found = re.search(r"\{.*\}", r.choices[0].message.content or "", re.S)
    try:
        raw = json.loads(found[0])["items"] if found else []
    except (ValueError, KeyError, TypeError):
        raw = []
    out = []
    for x in raw[:8] if isinstance(raw, list) else []:
        try:
            kcal, protein = int(x["kcal"]), int(x["protein"])
            if 0 <= kcal <= 2000 and 0 <= protein <= 150 and protein * 4 <= kcal + 20:
                out.append({"name": tidy(str(x["name"]), 40), "amount": tidy(str(x.get("amount") or ""), 30), "kcal": kcal, "protein": protein, "group": x.get("group") if x.get("group") in coach.GROUPS else "grain"})
        except (KeyError, TypeError, ValueError):
            continue
    return out


@lru_cache(maxsize=1)
def fixed_lines():
    return json.loads((Path(__file__).parent / "static" / "lines.json").read_text(encoding="utf8"))


def trainer(text, who, lang, name="", facts="", key=None):
    """Works out what the person wants, tells the app which action to take, and lets the coach say it."""
    c = client(key)
    a = c.decisions.create(model=JUDGE, state={"person_says": text}, questions=coach.TRAINER).answers
    note("prism", 1)
    want, move, place = a["want"].choice, a["move"].choice, a["place"].choice
    if coach.pain(text, a["pain"].noul):  # fixed wording, never improvised
        red = any(w in text.lower() for w in coach.RED_WORDS)
        return {"heard": text, "do": "pain", "place": place if place != "other" else "", "red": red, "say": fixed_lines()[lang][who]["red" if red else "painask" if place == "other" else "paincare"]}
    if want in ("swap", "show") and move == "none":
        want = "question"
    out = {"heard": text, "do": want, "move": move if want in ("swap", "show") else "", "glasses": int(a["glasses"].choice) if want == "water" else 0}
    if want == "show":  # how to do a move is never improvised
        return {**out, "say": fixed_lines()[lang][who]["how_" + move]}
    eaten = ""
    if want == "food":
        out["food"] = meal(text, key)
        eaten = ", ".join(f'{x["amount"]} {x["name"]}'.strip() for x in out["food"]) or text
    order = coach.DOING[want].format(move=coach.MOVES[move], glasses=out["glasses"], food=eaten)
    r = c.chat.completions(model=CHAT, max_tokens=170, temperature=.6, messages=[{"role": "system", "content": coach.trainer_prompt(who, lang, name, order, facts if want in ("progress", "question", "chat") else "")}, {"role": "user", "content": text}])
    note("105b", 1)
    return {**out, "say": one_script(tidy(r.choices[0].message.content or "", 300), lang)}
