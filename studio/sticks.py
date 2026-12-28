"""Draws the stick figures from controls.py the way pose models expect them. sticks.py <joints.json> <folder> [move ...]"""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw

LIMBS = [("neck", "shoR"), ("neck", "shoL"), ("shoR", "elbR"), ("elbR", "wriR"), ("shoL", "elbL"), ("elbL", "wriL"), ("neck", "hipR"), ("hipR", "kneR"), ("kneR", "ankR"), ("neck", "hipL"), ("hipL", "kneL"), ("kneL", "ankL"), ("neck", "nose"), ("nose", "eyeR"), ("eyeR", "earR"), ("nose", "eyeL"), ("eyeL", "earL")]
HUES = [(255, 0, 0), (255, 85, 0), (255, 170, 0), (255, 255, 0), (170, 255, 0), (85, 255, 0), (0, 255, 0), (0, 255, 85), (0, 255, 170), (0, 255, 255), (0, 170, 255), (0, 85, 255), (0, 0, 255), (85, 0, 255), (170, 0, 255), (255, 0, 255), (255, 0, 170), (255, 0, 85)]
DOTS = ["nose", "neck", "shoR", "elbR", "wriR", "shoL", "elbL", "wriL", "hipR", "kneR", "ankR", "hipL", "kneL", "ankL", "eyeR", "eyeL", "earR", "earL"]


def draw(j, w, h, k=3):
    im = Image.new("RGB", (w * k, h * k)); d = ImageDraw.Draw(im)
    for (a, b), c in zip(LIMBS, HUES):
        (x0, y0, _), (x1, y1, _) = j[a], j[b]; x0, y0, x1, y1 = (v * k for v in (x0, y0, x1, y1))
        L, t, mx, my, r = math.hypot(x1 - x0, y1 - y0) / 2, math.atan2(y1 - y0, x1 - x0), (x0 + x1) / 2, (y0 + y1) / 2, 4 * k
        d.polygon([(mx + L * math.cos(q) * math.cos(t) - r * math.sin(q) * math.sin(t), my + L * math.cos(q) * math.sin(t) + r * math.sin(q) * math.cos(t)) for q in (i * math.pi / 18 for i in range(36))], fill=tuple(int(v * .6) for v in c))
    for n, c in zip(DOTS, HUES):
        x, y, _ = j[n]; d.ellipse([(x - 4) * k, (y - 4) * k, (x + 4) * k, (y + 4) * k], fill=c)
    return im.resize((w, h), Image.LANCZOS)


if __name__ == "__main__":
    J, out, only = json.load(open(sys.argv[1])), Path(sys.argv[2]), sys.argv[3:]
    for name, f in J.items():
        if only and name not in only: continue
        (out / name).mkdir(parents=True, exist_ok=True)
        for i, j in enumerate(f["frames"]): draw(j, f["w"], f["h"]).save(out / name / f"{i:03}.png")
