import os
import re
import time
from collections import defaultdict, deque
from pathlib import Path

from fastapi import FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sarvamai.core.api_error import ApiError

from . import coach, voice

STATIC = Path(__file__).parent / "static"
app = FastAPI(title="Ek Aur!")
app.add_middleware(GZipMiddleware, minimum_size=1500)


@app.middleware("http")
async def fresh(request, call_next):
    r = await call_next(request)
    if request.url.path.startswith("/static/") or request.url.path in ("/", "/sw.js"):
        r.headers["Cache-Control"] = "no-cache"
    return r


def own_key(k):
    """People can bring their own Sarvam key. It is used for this one request and never stored."""
    if k and not re.fullmatch(r"[A-Za-z0-9_\-]{16,120}", k):
        raise HTTPException(400, "That key does not look right.")
    return k or None


def guard(fn, *a, **k):
    try:
        return fn(*a, **k)
    except LookupError:
        raise HTTPException(503, "No Sarvam key is set up.")
    except ApiError as e:
        code = e.status_code or 502
        raise HTTPException(code if code in (401, 402, 403, 429) else 502, {401: "Sarvam did not accept the key.", 403: "Sarvam did not accept the key.", 402: "The Sarvam credits have run out.", 429: "Too many requests. Wait a moment."}.get(code, "Sarvam could not answer just now."))


seen = defaultdict(deque)
HOURLY = {"say": 400, "talk": 90}  # plenty for a workout, too little to drain the credits


def visitor(request):
    if os.environ.get("VERCEL"):  # Vercel sets this header itself, so a visitor cannot fake it
        return request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    return request.client.host if request.client else ""


def fair(request, what, key):
    """Limits each visitor while they use the site's own key. People with their own key are not limited."""
    if key:
        return
    now, q = time.time(), seen[(what, visitor(request))]
    while q and q[0] < now - 3600:
        q.popleft()
    if len(q) >= HOURLY[what]:
        raise HTTPException(429, "That is a lot for one hour. Take a break, or add your own Sarvam key in Settings.")
    q.append(now)
    if len(seen) > 5000:
        seen.clear()


class Say(BaseModel):
    text: str = Field(min_length=1, max_length=320)
    who: str = "arjun"
    lang: str = "hi-IN"


def check(who, lang):
    if who not in coach.COACHES or lang not in coach.LANGS:
        raise HTTPException(400, "Unknown coach or language.")


@app.post("/api/say")
def say(b: Say, request: Request, x_sarvam_key: str | None = Header(None)):
    check(b.who, b.lang)
    if not (voice.BAKED / voice.file_for(b.text, b.who, b.lang)).exists():
        fair(request, "say", x_sarvam_key)
    return Response(guard(voice.speak, b.text, b.who, b.lang, own_key(x_sarvam_key)), media_type="audio/mpeg")


@app.post("/api/talk")
def talk(request: Request, audio: UploadFile | None = File(None), text: str = Form("", max_length=400), who: str = Form("arjun"), lang: str = Form("hi-IN"), name: str = Form("", max_length=30), move: str = Form("", max_length=30),
         done: int = Form(0, ge=0, le=500), target: int = Form(0, ge=0, le=500), excuses: int = Form(0, ge=0, le=50), past: str = Form("", max_length=600), x_sarvam_key: str | None = Header(None)):
    check(who, lang)
    k = own_key(x_sarvam_key)
    fair(request, "talk", k)
    if audio is not None:
        raw = audio.file.read(3_000_001)
        if len(raw) > 3_000_000:
            raise HTTPException(413, "That recording is too long.")
        if len(raw) > 800:
            text = guard(voice.listen, raw, audio.content_type or "audio/webm", lang, k)
    text = text.strip()
    if not text:
        return {"heard": "", "kind": "silence", "do": "go", "say": ""}
    clean = [re.sub(r"[\r\n{}<>]", " ", p).strip()[:90] for p in past.split("|") if p.strip()]
    return guard(voice.answer, text, who, lang, re.sub(r"[^\w .'-]", "", name), move, done, target, excuses, clean, k)


@app.post("/api/trainer")
def trainer(request: Request, audio: UploadFile | None = File(None), text: str = Form("", max_length=400), who: str = Form("arjun"), lang: str = Form("hi-IN"), name: str = Form("", max_length=30), facts: str = Form("", max_length=900), x_sarvam_key: str | None = Header(None)):
    """The coach outside a workout: hears a request and answers with an action for the app plus something to say."""
    check(who, lang)
    k = own_key(x_sarvam_key)
    fair(request, "talk", k)
    if audio is not None:
        raw = audio.file.read(3_000_001)
        if len(raw) > 3_000_000:
            raise HTTPException(413, "That recording is too long.")
        text = guard(voice.listen, raw, audio.content_type or "audio/webm", lang, k) if len(raw) > 800 else ""
    if not text.strip():
        return {"heard": "", "do": "none", "say": ""}
    return guard(voice.trainer, text.strip(), who, lang, re.sub(r"[^\w .'-]", "", name), re.sub(r"[\r\n{}<>]", " ", facts), k)


@app.post("/api/listen")
def listen(request: Request, audio: UploadFile = File(...), lang: str = Form("hi-IN"), x_sarvam_key: str | None = Header(None)):
    check("arjun", lang)
    fair(request, "talk", x_sarvam_key)
    raw = audio.file.read(3_000_000)
    return {"heard": guard(voice.listen, raw, audio.content_type or "audio/webm", lang, own_key(x_sarvam_key)) if len(raw) > 800 else ""}


@app.get("/api/status")
def status():
    return {"voice": bool(voice.key_from_env())}


app.mount("/static", StaticFiles(directory=STATIC), name="static")


@app.get("/sw.js")
def worker():
    return FileResponse(STATIC / "sw.js", media_type="text/javascript")


@app.get("/")
def home():
    return FileResponse(STATIC / "index.html")
