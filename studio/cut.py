"""Cuts the coaches out of their green background and saves small see-through pictures.
cut.py <folder of drawings>   names: man-squat-3.png -> static/art/arjun/squat-3.webp"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ART = Path(__file__).resolve().parents[1] / "app/static/art"
WHO = {"man": "arjun", "woman": "tara"}


def cut(im):
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b)
    edge = np.concatenate([spill[:6].ravel(), spill[:, :6].ravel(), spill[:, -6:].ravel()])
    key = max(.2, float(np.median(edge)))  # how green this background really is
    alpha = np.clip(1 - (spill - key * .22) / (key * .5), 0, 1)
    pure = spill / np.maximum(g, .05)  # a shadow on the backdrop is darker but still pure green
    alpha = np.where(g > .12, np.minimum(alpha, np.clip(1 - (pure - .45) / .25, 0, 1)), alpha)
    solid = alpha > .02
    back = np.median(a[:8].reshape(-1, 3), axis=0)
    out = np.where(solid[..., None], (a - (1 - alpha[..., None]) * back) / np.maximum(alpha[..., None], .05), 0)  # take the green out of soft edges
    out[..., 1] = np.minimum(out[..., 1], np.maximum(out[..., 2] * 1.06, (out[..., 0] + out[..., 2]) * .54) + .01)  # no green light on skin
    mask = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6))
    im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
    im.putalpha(mask)
    return im


if __name__ == "__main__":
    n = 0
    for f in sorted(Path(sys.argv[1]).glob("*.png")):
        who, _, rest = f.stem.partition("-")
        if who not in WHO: continue
        to = ART / WHO[who] / (rest + ".webp")
        if to.exists() and to.stat().st_mtime > f.stat().st_mtime: continue
        to.parent.mkdir(parents=True, exist_ok=True)
        cut(Image.open(f)).save(to, quality=84, method=5); n += 1
    print("cut", n)
