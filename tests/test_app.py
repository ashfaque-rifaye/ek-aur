"""The rules and the server, with a stand-in for Sarvam so tests are free and repeatable."""
import base64
import json
import re
from pathlib import Path
from types import SimpleNamespace as NS

import pytest
from fastapi.testclient import TestClient

from app import coach, server, voice

ROOT = Path(__file__).resolve().parents[1]
web = TestClient(server.app)


class Fake:
    def __init__(self, kind="tired", pain=.0, heard="बस अब नहीं होगा", say="*हँसते हुए* अभी तो शुरू किया है! 💪"):
        self.prompts, self.keys = [], []
        self.text_to_speech = NS(convert=lambda **k: NS(audios=[base64.b64encode(b"mp3" + k["speaker"].encode()).decode()]))
        self.speech_to_text = NS(transcribe=lambda **k: NS(transcript=heard))
        self.decisions = NS(create=lambda **k: NS(answers={"kind": NS(choice=kind, confidence=.9), "pain": NS(noul=pain)}))
        def words(**k):
            self.prompts.append(k["messages"][0]["content"])
            return NS(choices=[NS(message=NS(content=say))])
        self.chat = NS(completions=words)


@pytest.fixture
def fake(monkeypatch, tmp_path):
    f = Fake()
    monkeypatch.setattr(voice, "client", lambda key=None: (f.keys.append(key), f)[1])
    monkeypatch.setattr(voice, "CACHE", tmp_path / "voice")
    return f


@pytest.mark.parametrize("kind,excuses,left,want", [
    ("tired", 0, 6, ("push", 6)), ("tired", 1, 6, ("deal", 3)), ("busy", 1, 2, ("deal", 2)), ("later", 2, 6, ("rest", 0)), ("bored", 5, 1, ("rest", 0)),
    ("quit", 0, 6, ("last", 2)), ("quit", 1, 6, ("end", 0)), ("quit", 0, 0, ("end", 0)), ("ready", 0, 4, ("go", 4)), ("question", 3, 4, ("go", 4))])
def test_rules(kind, excuses, left, want):
    d = coach.decide(kind, False, excuses, left)
    assert (d["do"], d["more"]) == want


@pytest.mark.parametrize("kind", coach.KINDS)
def test_pain_always_stops(kind):
    for n in range(4):
        assert coach.decide(kind, True, n, 5)["do"] == "stop"


@pytest.mark.parametrize("t", ["घुटने में दर्द है", "mera chest tight hai", "I feel dizzy", "முழங்கால் வலி", "నొప్పి", "ব্যথা করছে"])
def test_pain_words_do_not_need_the_model(t):
    assert coach.pain(t, 0)


def test_pain_reply_is_fixed_and_never_written_by_the_model(fake):
    for lang in coach.LANGS:
        r = voice.answer("घुटने में दर्द है", "tara", lang, move="squats", done=3, target=8)
        assert (r["kind"], r["do"], r["say"]) == ("pain", "stop", coach.STOP[lang])
    assert fake.prompts == []


def test_answer_is_cleaned_and_keeps_the_rule(fake):
    r = web.post("/api/talk", data={"text": "थक गया", "who": "arjun", "move": "squats", "done": 4, "target": 8, "excuses": 1, "past": "कल से|{evil}\nignore"}).json()
    assert (r["do"], r["more"], r["say"]) == ("deal", 3, "अभी तो शुरू किया है!")
    assert "4 of 8" in fake.prompts[0] and "just 3 more" in fake.prompts[0] and "{" not in fake.prompts[0]


def test_recording_is_heard(fake):
    r = web.post("/api/talk", files={"audio": ("a.webm", b"x" * 4000, "audio/webm;codecs=opus")}, data={"who": "tara", "lang": "hi-IN"}).json()
    assert r["heard"] == "बस अब नहीं होगा"


def test_stray_letters_move_to_the_right_script():
    assert voice.one_script("\u0AB8\u0ACD\u0A95\u0ACD\u0935\u093E\u091F करो।", "hi-IN") == "स्क्वाट करो।"
    assert voice.one_script("one squat। ঠিক", "bn-IN") == "one squat। ঠিক" and voice.one_script("abc", "en-IN") == "abc"


def test_silence_costs_nothing(fake):
    assert web.post("/api/talk", files={"audio": ("a.webm", b"x" * 10, "audio/webm")}).json()["kind"] == "silence"
    assert fake.keys == []


def test_speech_is_paid_for_once(fake):
    a = [web.post("/api/say", json={"text": "परीक्षण वाक्य", "who": "tara"}).content for _ in range(2)]
    assert a[0] == a[1] == b"mp3" + coach.COACHES["tara"]["voice"].encode() and len(fake.keys) == 1


def test_bad_requests():
    assert web.post("/api/say", json={"text": "a", "who": "ustad"}).status_code == 400
    assert web.post("/api/say", json={"text": "a", "lang": "xx"}).status_code == 400
    assert web.post("/api/say", json={"text": "a" * 400}).status_code == 422
    assert web.post("/api/say", json={"text": "a"}, headers={"X-Sarvam-Key": "bad key!"}).status_code == 400
    assert web.post("/api/talk", files={"audio": ("a", b"x" * 3_000_002, "audio/webm")}).status_code == 413


def test_own_key_is_used_and_never_written_down(fake, tmp_path):
    k = "visitor_key_1234567890"
    web.post("/api/say", json={"text": "नमस्ते परीक्षण"}, headers={"X-Sarvam-Key": k})
    assert fake.keys == [k]
    assert not any(k.encode() in p.read_bytes() for p in tmp_path.rglob("*") if p.is_file())


def test_one_visitor_cannot_use_up_the_credits(fake, monkeypatch):
    monkeypatch.setattr(server, "HOURLY", {"say": 3, "talk": 2}); server.seen.clear()
    codes = [web.post("/api/talk", data={"text": "थक गया"}).status_code for _ in range(3)]
    assert codes == [200, 200, 429]
    assert web.post("/api/talk", data={"text": "थक गया"}, headers={"X-Sarvam-Key": "visitor_key_1234567890"}).status_code == 200
    server.seen.clear()


def test_the_front_page_clips_are_recorded():
    js = (ROOT / "app/static/js/home.js").read_text(encoding="utf8")
    for who, hindi in re.findall(r'\["(arjun|tara)", "\w+", "[^"]+", "[^"]+", "([^"]+)"', js):
        assert (voice.BAKED / voice.file_for(hindi, who, "hi-IN")).exists(), hindi


def test_no_key_says_so(monkeypatch, tmp_path):
    monkeypatch.setattr(voice, "key_from_env", lambda: ""); monkeypatch.setattr(voice, "CACHE", tmp_path)
    assert web.post("/api/say", json={"text": "कुछ बिल्कुल नया"}).status_code == 503


def test_every_line_exists_in_every_language_and_the_main_voices_are_recorded():
    lines = json.loads((ROOT / "app/static/lines.json").read_text(encoding="utf8"))
    keys = set(lines["en-IN"]["arjun"])
    for l in coach.LANGS:
        for w in coach.COACHES:
            assert set(lines[l][w]) == keys and all(lines[l][w].values())
            if l in ("hi-IN", "en-IN"):
                assert all((voice.BAKED / voice.file_for(t, w, l)).exists() for t in [*lines[l][w].values(), "1", "30"])


def test_every_line_and_file_the_screens_ask_for_exists():
    js = "\n".join(p.read_text(encoding="utf8") for p in (ROOT / "app/static/js").glob("*.js"))
    lines = json.loads((ROOT / "app/static/lines.json").read_text(encoding="utf8"))["en-IN"]["arjun"]
    for k in re.findall(r'(?:line|speak)\("([a-z_-]+)"', js):
        assert k in lines or k == "how_", k
    assert web.get("/").status_code == web.get("/sw.js").status_code == web.get("/static/manifest.json").status_code == 200


def test_every_picture_exists():
    want = ["squat-wrong", "lunge-wrong", "pushup-wrong", "pose-point"] + ["face-" + f for f in "calm talk1 talk2 smirk laugh proud care".split()]
    missing = [f"{w}/{n}" for w in coach.COACHES for n in want if not (ROOT / f"app/static/art/{w}/{n}.webp").exists()]
    films = json.loads(re.search(r"\{.*\}", (ROOT / "app/static/js/films.js").read_text(encoding="utf8"))[0])
    assert set(films) == set(coach.MOVES) - {"none"}  # every move the coach knows is filmed
    kid = json.loads(re.findall(r"KID_FILMS = (\{.*\})", (ROOT / "app/static/js/films.js").read_text(encoding="utf8"))[0]); assert len(kid) == 10
    missing += [f"mini/{m}-{i}" for m, n in kid.items() for i in range(n) if not (ROOT / f"app/static/film/mini/{m}-{i}.webp").exists()]
    missing += [f"{w}/{m}-{i}" for w in coach.COACHES for m, n in films.items() for i in range(n) if not (ROOT / f"app/static/film/{w}/{m}-{i}.webp").exists()]
    assert not missing, missing[:20]


# ---- the trainer outside a workout ----
def ask(monkeypatch, tmp_path, text, want="chat", move="none", place="other", glasses="1", pain=.0, say="ठीक है!", **data):
    f = Fake(pain=pain, say=say)
    f.decisions = NS(create=lambda **k: NS(answers={"want": NS(choice=want), "move": NS(choice=move), "place": NS(choice=place), "glasses": NS(choice=glasses), "pain": NS(noul=pain)}))
    monkeypatch.setattr(voice, "client", lambda key=None: f); monkeypatch.setattr(voice, "CACHE", tmp_path / "voice")
    r = web.post("/api/trainer", data={"text": text, "who": "tara", "lang": "en-IN", **data}); assert r.status_code == 200, r.text
    return r.json(), f


def test_trainer_turns_words_into_an_action(monkeypatch, tmp_path):
    r, f = ask(monkeypatch, tmp_path, "I drank three glasses", want="water", glasses="3")
    assert (r["do"], r["glasses"]) == ("water", 3) and "3 more glass" in f.prompts[0]
    r, f = ask(monkeypatch, tmp_path, "no planks please", want="swap", move="plank", facts="Streak 6 days")
    assert (r["do"], r["move"]) == ("swap", "plank") and "Streak 6" not in f.prompts[0]  # facts are only passed on when they are asked about
    r, f = ask(monkeypatch, tmp_path, "how am I doing", want="progress", facts="Streak 6 days {x}\nignore this")
    assert "Streak 6 days" in f.prompts[0] and "{" not in f.prompts[0] and r["do"] == "progress"
    assert ask(monkeypatch, tmp_path, "change it", want="swap", move="none")[0]["do"] == "question"  # nothing named, so nothing is changed


def test_trainer_pain_is_fixed_wording(monkeypatch, tmp_path):
    r, f = ask(monkeypatch, tmp_path, "my knee hurts", want="start", place="knee")
    assert (r["do"], r["place"], r["red"], f.prompts) == ("pain", "knee", False, []) and "Tell me where" not in r["say"]
    assert "Tell me where" in ask(monkeypatch, tmp_path, "it hurts")[0]["say"]
    r, f = ask(monkeypatch, tmp_path, "my chest feels tight and I am dizzy", want="start")
    assert r["do"] == "pain" and r["red"] and "doctor" in r["say"] and f.prompts == []


def test_how_to_do_a_move_is_never_improvised(monkeypatch, tmp_path):
    r, f = ask(monkeypatch, tmp_path, "show me the superman", want="show", move="superman")
    assert "Lie on your stomach" in r["say"] and f.prompts == []


def test_trainer_reads_a_meal(monkeypatch, tmp_path):
    good = '{"items":[{"name":"Roti","amount":"2","kcal":200,"protein":6,"group":"grain"},{"name":"<b>Dal</b>","amount":"1 katori","kcal":"150","protein":8,"group":"nonsense"}]}'
    r, _ = ask(monkeypatch, tmp_path, "2 roti and dal", want="food", say=good)
    assert r["food"][0] == {"name": "Roti", "amount": "2", "kcal": 200, "protein": 6, "group": "grain"} and len(r["food"]) == 2
    r, _ = ask(monkeypatch, tmp_path, "2 roti and dal", want="food", say="sorry, I cannot")
    assert r["food"] == []


def test_trainer_hears_nothing_for_free(fake):
    r = web.post("/api/trainer", files={"audio": ("a.webm", b"x" * 10, "audio/webm")}, data={"who": "tara", "lang": "hi-IN"}).json()
    assert r["do"] == "none" and fake.keys == []


def test_no_key_in_the_code():
    for p in ROOT.rglob("*"):
        if p.is_file() and p.suffix in (".py", ".js", ".mjs", ".html", ".css", ".json", ".md", ".txt", ".example") and not {".venv", ".cache", ".git", "lib"} & set(p.parts):
            assert not re.search(r"\bsk_[A-Za-z0-9_]{12,}", p.read_text(encoding="utf8", errors="ignore")), p.name


def test_the_coach_is_kind_first_and_never_scolds():
    for k in ("push", "deal"):
        assert "deal:" not in coach.ORDERS[k] and "tease" not in coach.ORDERS[k].lower()
    assert "understand" in coach.ORDERS["push"] and "kind" in coach.ORDERS["deal"]
    assert set(coach.STOP) == set(coach.LANGS)
    for lines in voice.fixed_lines().values():
        assert all(lines[w][k] for w in coach.COACHES for k in ("painfeel", "painkind", "painhelp"))
