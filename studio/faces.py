"""Keeps the coach's face sharp when the head moves fast: carries the face from the nearest clean picture of the same film onto the smeared ones.
faces.py <film folder> <clean picture numbers, from 0> [who-move ...]   only for moves where the head travels but does not turn"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HALF, TALL = 37, 47  # half the width and height of the head, in pixels of a 416 x 640 film


def head(im):
    """Middle of the head, from its outline against the green."""
    a = im.astype(int); m = (a[..., 1] - np.maximum(a[..., 0], a[..., 2])) < 60
    top = next(y for y in range(im.shape[0]) if m[y].sum() > 8)
    xs = np.where(m[top:top + 22].any(0))[0]
    return int(np.median(xs)), top + TALL - 5


def match(near, face):
    """Where the face fits best inside a slightly larger piece of the smeared picture."""
    blur = lambda a: np.asarray(Image.fromarray(a.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5)))[::2, ::2].astype(np.float32)
    f = blur(face); f = (f - f.mean()) / f.std(); best = (-1, 0, 0)
    for dy in range(near.shape[0] - face.shape[0] + 1):
        for dx in range(near.shape[1] - face.shape[1] + 1):
            g = blur(near[dy:dy + face.shape[0], dx:dx + face.shape[1]]); best = max(best, (float(((g - g.mean()) / g.std() * f).mean()), dy, dx))
    return best


def mend(folder, clean, HALF=HALF):
    files = sorted(Path(folder).glob("[0-9]*.png")); pics = [np.asarray(Image.open(f).convert("RGB")).copy() for f in files]
    soft = Image.new("L", (2 * HALF + 24, 2 * TALL + 24)); ImageDraw.Draw(soft).ellipse((12, 12, 2 * HALF + 12, 2 * TALL + 12), fill=255)
    soft = np.asarray(soft.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[..., None] / 255
    H, W = soft.shape[0] // 2, soft.shape[1] // 2
    faces = {}
    for i in clean:
        x, y = head(pics[i]); faces[i] = (x, y, pics[i][y - H:y + H, x - W:x + W].astype(np.float32))
    for i, im in enumerate(pics):
        if i in clean: continue
        x0, y0 = head(im)
        n = min(clean, key=lambda c: (abs(faces[c][1] - y0) + abs(faces[c][0] - x0), abs(c - i))); face = faces[n][2]
        pad = 14; y1, x1 = max(0, y0 - H - pad), max(0, x0 - W - pad)
        near = im[y1:y0 + H + pad, x1:x0 + W + pad]
        how, dy, dx = match(near, face); y, x = y1 + dy, x1 + dx
        spot = im[y:y + 2 * H, x:x + 2 * W].astype(np.float32); s = soft[:2 * H, :2 * W]
        im[y:y + 2 * H, x:x + 2 * W] = (spot * (1 - s) + face * s).clip(0, 255).astype(np.uint8)
        Image.fromarray(im).save(files[i]); print(files[i].parent.name, i, "from", n, f"{how:.2f}")


if __name__ == "__main__":
    root, clean, *names = sys.argv[1:]; clean, _, half = clean.partition("@")  # "0,6,7@46": a wider head, seen from the side
    for n in names: mend(Path(root) / n, [int(c) for c in clean.split(",")], int(half or HALF))
