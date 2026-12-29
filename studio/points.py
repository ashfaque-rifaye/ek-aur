"""Turns the Blender movements into the body points a phone camera would see, for testing the rep counter.
blender -b -P points.py -- tests/points.json"""
import json, math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import cast, more, moves

random.seed(3)
IDX = {0: "nose", 7: "earL", 8: "earR", 11: "shoL", 12: "shoR", 13: "elbL", 14: "elbR", 15: "wriL", 16: "wriR", 23: "hipL", 24: "hipR", 25: "kneL", 26: "kneR", 27: "ankL", 28: "ankR", 29: "heeL", 30: "heeR", 31: "toeL", 32: "toeR"}


def body(pose):
    M = cast.solve(pose)
    at = lambda b, v=(0, 0, 0): M[b] @ Vector(v)
    p = {"nose": at("head", (0, .12, .14)), "earL": at("head", (.09, .12, 0)), "earR": at("head", (-.09, .12, 0))}
    for s in "LR":
        p |= {"sho" + s: at("upperarm." + s), "elb" + s: at("forearm." + s), "wri" + s: at("hand." + s), "hip" + s: at("thigh." + s), "kne" + s: at("shin." + s), "ank" + s: at("foot." + s),
              "toe" + s: at("foot." + s, (0, .15, 0)), "hee" + s: at("foot." + s, (0, -.06, 0))}
    return p


LONG = {"buttkick": .9, "punch": 1.3, "climber": 1.2, "bicycle": 2.2, "jumpsquat": 2.0, "star": 2.2, "frog": 2.2, "swim": 1.8, "armcircle": 2.4}
HOLD = ("cobra", "child", "dog", "fold", "warrior", "tree", "chair", "triangle", "hundred", "teaser")
FLOOR = ("kneepush", "crunch", "legraise", "superman", "cobra", "catcow", "dog", "child", "birddog", "climber", "bicycle", "hundred", "teaser", "rollup", "swim")


def film(name, yaw, reps, shape, dist=3.1, high=.75, fps=15, speed=1.0, noise=.004):
    if name in moves.CLIPS: fn, secs = moves.CLIPS[name]
    elif name in more.LOOPED: fn, secs = more.LOOPED[name][0], LONG.get(name, 4)
    elif name in HOLD: fn, secs = (lambda t, f=more.STAGED[name][0]: f(min(1, t * reps * 3))), 4   # into the position, then held
    else: fn, secs = (lambda t, f=more.STAGED[name][0]: f(moves.cycle(t))), 3
    secs /= speed
    lying = name in ("pushup", "plank", "bridge", *FLOOR)
    pts = [body(fn(0))]
    out, n = [], round(secs * reps * fps)
    cy, sy = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    f = 1.35  # a phone's front camera, roughly
    for i in range(-fps, n + fps):  # a second of standing still at each end
        t = min(max(i, 0), n) / fps / secs
        b = body(fn(t / reps if name in HOLD else t % 1 if t < reps else 0))
        row = []
        for k in range(33):
            if k not in IDX:
                row.append([.5, .5, 0]); continue
            v = b[IDX[k]]
            x, y = v.x * cy - v.y * sy, v.x * sy + v.y * cy
            z = dist + y
            u = .5 + f * x / z / (2 * shape) * 1.0 + random.gauss(0, noise)
            w = .5 - f * (v.z - (high if not lying else .35)) / z / 2 + random.gauss(0, noise)
            row.append([round(u, 4), round(w, 4), .95 if 0 <= u <= 1 and 0 <= w <= 1 else .2])
        out.append(row)
    return {"move": name, "yaw": yaw, "reps": reps, "shape": shape, "fps": fps, "speed": speed, "frames": out}


J = []
for yaw in (0, 35, 60, 90): J += [film("squat", yaw, 5, .75), film("squat", yaw, 5, .75, speed=1.7)]
J += [film("squat_wrong", 60, 3, .75)]
for yaw in (0, 45, 90): J += [film("lunge", yaw, 3, .75)]        # each loop is two lunges
for yaw in (0, 25): J += [film("jack", yaw, 8, .75), film("knees", yaw, 8, .75)]  # each loop is two knees
for yaw in (60, 90): J += [film("pushup", yaw, 5, 1.33), film("bridge", yaw, 5, 1.33), film("plank", yaw, 4, 1.33)]
J += [film("pushup_wrong", 90, 3, 1.33), film("idle", 0, 4, .75), film("wave", 20, 6, .75), film("talk", 40, 4, .75)]
for n in ("sumo", "jumpsquat", "calf", "sidelunge", "crosscrunch", "buttkick", "punch", "armcircle", "sidebend"):
    for yaw in ((30, 60) if n == "punch" else (0, 20) if n in ("sidelunge", "sidebend", "sumo", "crosscrunch") else (0, 45)): J += [film(n, yaw, 5, .75)]
for n in ("kneepush", "crunch", "legraise", "superman", "catcow", "birddog", "climber", "bicycle"):
    for yaw in (70, 90): J += [film(n, yaw, 5, 1.33)]
J += [film("cobra", 90, 2, 1.33), film("child", 90, 2, 1.33), film("dog", 90, 2, 1.33), film("fold", 80, 2, .75)]
J += [film(n, y, 2, .75) for n in ("warrior", "tree", "triangle") for y in (0, 15)] + [film("chair", y, 2, .75) for y in (45, 80)] + [film(n, y, 2, 1.33) for n in ("hundred", "teaser") for y in (75, 90)]
J += [film(n, y, 5, .75) for n in ("star", "frog") for y in (0, 30)] + [film(n, y, 5, 1.33) for n in ("rollup", "swim") for y in (70, 90)]
json.dump(J, open(sys.argv[sys.argv.index("--") + 1], "w"), separators=(",", ":"))
print("films", len(J))
