"""Cuts the coaches out of their green background and saves small see-through pictures.
cut.py <folder of drawings>   names: man-squat-3.png -> static/art/arjun/squat-3.webp
cut.py --films <folder of films>   man-squat/001.png ... -> static/film/arjun/squat-0.webp ..., and lists them in films.js"""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ART = Path(__file__).resolve().parents[1] / "app/static/art"
WHO = {"man": "arjun", "woman": "tara", "mini": "mini"}


def cut(im, yellow=False):
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b)
    edge = np.concatenate([spill[:6].ravel(), spill[:, :6].ravel(), spill[:, -6:].ravel()])
    key = max(.07, float(np.median(edge)))  # how green this background really is
    alpha = np.clip(1 - (spill - key * .22) / (key * .5), 0, 1)
    # a floor shadow is darker but still pure green: clear it, only in the strip at the figure's feet so clothes are never touched
    rows = np.where((alpha > .9).sum(1) > 3)[0]
    floor = np.zeros_like(g, bool)
    floor[int(rows[-1] - (rows[-1] - rows[0]) * .09):] = True
    pure = spill / np.maximum(g, .05)
    alpha = np.where(floor & (g > .24), np.minimum(alpha, np.clip(1 - (pure - .5) / .25, 0, 1)), alpha)
    # keep only what is attached to the figure
    see = Image.fromarray(((alpha > .06) * 255).astype(np.uint8)).resize((im.width // 4, im.height // 4), Image.BOX).point(lambda v: 255 if v > 60 else 0)
    core = np.asarray(Image.fromarray(((alpha > .97) * 255).astype(np.uint8)).resize(see.size, Image.BOX).filter(ImageFilter.MinFilter(9))) > 250
    grow, room = core, np.asarray(see) > 0
    while True:
        more = (np.asarray(Image.fromarray((grow * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0) & room
        if more.sum() == grow.sum():
            break
        grow = more
    if core.any():
        keep = Image.fromarray((grow * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).resize(im.size)
        alpha = alpha * (np.asarray(keep) > 100)
    solid = alpha > .02
    back = np.median(a[:8].reshape(-1, 3), axis=0)
    out = np.where(solid[..., None], (a - (1 - alpha[..., None]) * back) / np.maximum(alpha[..., None], .05), 0)  # take the green out of soft edges
    out[..., 1] = np.minimum(out[..., 1], out[..., 0] * .9 + .02) if yellow else np.minimum(out[..., 1], np.maximum(out[..., 2] * 1.06, (out[..., 0] + out[..., 2]) * .54) + .01)  # no green light on skin
    mask = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6))
    im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
    im.putalpha(mask)
    return im


def film(folder):
    """Cuts one finished film. A round film ends on the picture it started with, so its last one is dropped."""
    who, move = folder.name.split("-"); f = sorted(folder.glob("[0-9]*.png")); n = 32 if len(f) == 33 else len(f)
    to = ART.parent / "film" / WHO[who]; to.mkdir(parents=True, exist_ok=True)
    if len(f) in (17, 33):
        for i, p in enumerate(f[:n]):
            q = to / f"{move}-{i}.webp"
            if not q.exists() or q.stat().st_mtime < p.stat().st_mtime: cut(Image.open(p), who == "mini").save(q, quality=80, method=5)
        return f"{who}-{move}", n


if __name__ == "__main__" and sys.argv[1] == "--films":
    with ProcessPoolExecutor(5) as ex: got = dict(x for x in ex.map(film, [d for d in sorted(Path(sys.argv[2]).iterdir()) if d.is_dir()]) if x)
    both = {k[4:]: n for k, n in got.items() if k.startswith("man-") and "woman-" + k[4:] in got}
    kid = {k[5:]: n for k, n in got.items() if k.startswith("mini-")}
    (ART.parent / "js/films.js").write_text("// Written by studio/cut.py: how many pictures each filmed movement has.\nexport const FILMS = " + json.dumps(both) + ";\n// Mini, in Kids mode\nexport const KID_FILMS = " + json.dumps(kid) + ";\n", encoding="utf8", newline="\n")
    print("films", len(got), "ready for both coaches", len(both)); sys.exit()
if __name__ == "__main__":
    n = 0
    for f in sorted(Path(sys.argv[1]).glob("*.png")):
        who, _, rest = f.stem.partition("-")
        if who not in WHO: continue
        to = ART / WHO[who] / (rest + ".webp")
        if to.exists() and to.stat().st_mtime > f.stat().st_mtime: continue
        to.parent.mkdir(parents=True, exist_ok=True)
        cut(Image.open(f), who == "mini").save(to, quality=84, method=5); n += 1
    print("cut", n)
