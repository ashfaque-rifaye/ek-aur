"""Draws the coaches in each guide pose with FLUX.2 klein, running locally in sd-server.

draw.py <guide folder> <output folder> [coach ...] [--moves a,b] [--stages 0,3,6]
"""
import argparse, base64, io, sys, time
from pathlib import Path
import httpx
import numpy as np
from PIL import Image, ImageFilter

SERVER = "http://127.0.0.1:8368/sdapi/v1/txt2img"
HERE = Path(__file__).parent
WHO = {"man": "the man", "woman": "the woman"}
STAGES = {"squat": 7, "lunge": 7, "jack": 6, "knees": 5, "pushup": 6, "bridge": 5, "plank": 1}
LOOK = ("Stylised semi-realistic 3D animated feature film render, soft studio light. Natural adult proportions, natural hands with five fingers. "
        "Plain clothing with no logos. Background: one flat, even, pure bright green (#00FF00) chroma key colour everywhere, no floor line, no shadow on the background.")


DRESS = {"man": "He wears a plain black crew-neck training t-shirt with thin marigold piping.", "woman": "She wears a plain teal crew-neck short-sleeved training t-shirt with thin marigold piping."}
FACES = {  # all drawn over the first one, so only the expression moves
    "talk1": "Only change the mouth: lips slightly parted, in the middle of saying a word. Everything else stays exactly the same.",
    "talk2": "Only change the mouth: open wide, saying a loud 'AH', upper teeth visible. Everything else stays exactly the same.",
    "smirk": "Only change the face: one eyebrow raised, a playful doubtful smirk, not believing an excuse. Everything else stays exactly the same.",
    "laugh": "Only change the face: a big happy open laugh, eyes smiling. Everything else stays exactly the same.",
    "proud": "Only change the face: a wide proud warm smile showing teeth. Everything else stays exactly the same.",
    "care": "Only change the face: a gentle, concerned look, eyebrows drawn together, mouth closed. Everything else stays exactly the same.",
}
WRONG = ["squat", "pushup", "lunge"]
BODY = {"man": "a lean athletic fair-skinned man with tousled dark brown hair and light stubble, wearing a plain jet-black t-shirt with thin marigold piping, plain jet-black joggers and white trainers",
        "woman": "a lean athletic fair-skinned woman with a long chestnut ponytail, wearing a plain teal t-shirt with thin marigold piping, plain full-length jet-black leggings and white trainers"}

CLOTH = {"man": "The t-shirt and the joggers are both jet black, exactly the colours of image 1.", "woman": "The t-shirt is deep teal and the leggings are jet black, exactly the colours of image 1."}
ARMS = {"squat": "Both arms are stretched straight out in front; nothing hangs at the sides.", "lunge": "Both hands rest on the hips.", "jack": "Each shoulder has one arm, exactly as in image 1.",
        "knees": "Both elbows are bent, like a runner's.", "pushup": "Both hands and the toes are on the floor.", "bridge": "Lying face up; both arms lie flat on the floor beside the body.", "plank": "Both forearms are on the floor."}


def outline(p):
    """Which pixels belong to the figure, on a grey or a green background."""
    a = np.asarray(Image.open(p).convert("RGB").resize((320, 400))).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if g[2, 2] > 150:
        return ~((g > r * 1.25) & (g > b * 1.25) & (g > 90))
    return abs(a - a[2, 2]).max(-1) > 14


def match(a, like, guide):
    """How closely a drawing follows a picture's outline, less the share of black clothing that came out lighter,
    less bare arms that turned black or white (wristbands), less anything drawn well away from the guide (a third arm)."""
    m, n, k = outline(a), outline(like), outline(guide)
    pa, pg = (np.asarray(Image.open(p).convert("RGB").resize((320, 400))).max(-1) for p in (a, guide))
    black = k & m & (pg < 46)
    near = np.asarray(Image.fromarray((k * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(29))) > 0  # 14 pixels of room for hair and cloth
    stray = (m & ~near).sum() / m.sum()
    rgb, grb = (np.asarray(Image.open(p).convert("RGB").resize((320, 400))).astype(int) for p in (a, guide))
    skin = k & m & (grb[..., 0] > 150) & (grb[..., 0] - grb[..., 2] > 35)
    if k.any(1).sum() > 170:
        skin[: np.where(k.any(1))[0][0] + 62] = False  # upright: leave the head out, hair is meant to be dark
    band = ((rgb[..., 0] < 70) | (rgb.min(-1) > 205))[skin].mean() if skin.sum() > 100 else 0
    return (m & n).sum() / (m | n).sum() - (pa[black] > 88).mean() - 3 * stray - max(0, band - .06)


def best(prompt, refs, f, w, h, seed, like, guide, good):
    """Draws up to five times and keeps the one whose outline is closest to the picture it should follow."""
    top = -9
    for k in range(5):
        t = f.with_suffix(f".try{k}")
        draw(prompt, refs, t, w, h, seed + k * 7)
        m = match(t, like, guide)
        if m > top:
            top = m; t.replace(f)
        else:
            t.unlink()
        if top >= good or (k >= 2 and top >= .84):
            break
    print(f"  {f.name} matches {top:.2f}", flush=True)


def pose(who, name, guides, out, seed):
    """Two passes: the first colours in the guide figure so the pose is exact, the second gives it the film look."""
    f = out / f"{who}-{name}.png"
    if f.exists():
        return
    move = name.split("-")[0]
    w, h = (832, 544) if move in ("pushup", "bridge", "plank") else (640, 800)
    head, guide, flat = HERE / "coaches" / f"{who}-head.png", guides / f"{who}-{name}.png", out / "flat" / f"{who}-{name}.png"
    flat.parent.mkdir(exist_ok=True)
    arms = "" if "wrong" in name else ARMS[move]
    if not flat.exists():
        best(f"Image 1 is a photo of a mannequin; colour it in as {BODY[who]}. Only the surface changes: skin, hair, face, cloth. Same outline, same small head at the same height, same bent knees. {arms} "
             f"Bare wrists. Face and hair from image 2. Background becomes flat pure green #00FF00.", [guide, head], flat, w, h, seed, guide, guide, .85)
    tmp = out / "flat" / f"{who}-{name}-film.png"
    best(f"Edit image 1. Re-render the same picture as a detailed 3D animated feature film character like image 2: soft studio light, real fabric folds, soft skin shading, natural white trainers. {CLOTH[who]} "
         f"Same pose, same outline, same size and position, same face and hair as image 2. {arms} Bare wrists. Background stays flat pure green #00FF00.", [flat, head], tmp, w, h, seed, flat, guide, .88)
    tmp.replace(f)


def faces(who, out, seed):
    base = out / f"{who}-face-calm.png"
    if not base.exists():
        draw(f"A waist-up portrait of {WHO[who]} from image 1, facing the camera, hands on hips, head near the top of the picture, confident friendly closed-mouth smile. Keep the face, hair and clothes of image 1. {DRESS[who]} {LOOK}", [HERE / "coaches" / f"{who}.png"], base, 640, 720, seed)
    for n, say in FACES.items():
        f = out / f"{who}-face-{n}.png"
        if not f.exists():
            draw(f"Edit image 1. {say} Same person, same pose, same framing, same flat green background.", [base], f, 640, 720, seed)
    f = out / f"{who}-pose-point.png"
    if not f.exists():
        draw(f"A knee-up picture of {WHO[who]} from image 1, pointing straight at the viewer with one hand, the other hand on the hip, playful confident smile. Keep the face, hair and clothes of image 1. {DRESS[who]} {LOOK}", [HERE / "coaches" / f"{who}.png"], f, 640, 800, seed)


def b64(p):
    return base64.b64encode(Path(p).read_bytes()).decode()


def draw(prompt, refs, out, w, h, seed):
    t = time.time()
    r = httpx.post(SERVER, json=dict(prompt=prompt, width=w, height=h, steps=4, cfg_scale=1, seed=seed, extra_images=[b64(x) for x in refs]), timeout=600).json()
    if "images" not in r:
        print("failed", out.name, str(r)[:200], flush=True)
        return False
    out.write_bytes(base64.b64decode(r["images"][0]))
    print(out.name, f"{time.time() - t:.0f}s", flush=True)
    return True


def main():
    a = argparse.ArgumentParser()
    a.add_argument("guides", type=Path); a.add_argument("out", type=Path); a.add_argument("who", nargs="*", default=["man", "woman"])
    a.add_argument("--moves", default=",".join(STAGES)); a.add_argument("--seed", type=int, default=21); a.add_argument("--faces", action="store_true"); a.add_argument("--wrong", action="store_true")
    o = a.parse_args()
    o.out.mkdir(parents=True, exist_ok=True)
    for who in o.who:
        if o.faces:
            faces(who, o.out, o.seed)
        else:
            for name in [f"{m}-wrong" for m in WRONG] if o.wrong else [f"{m}-{i}" for m in o.moves.split(",") for i in range(STAGES[m])]:
                pose(who, name, o.guides, o.out, o.seed)


if __name__ == "__main__":
    main()
