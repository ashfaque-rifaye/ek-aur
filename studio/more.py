"""The rest of the exercise library. Each function gives the body's pose for a moment.

STAGED moves run from 0 (start) to 1 (far end) and are played there and back. LOOPED moves run once round, left then right.
"""
import math

from cast import ANKLE, FORE, HIP, HIPX, SHOX, SHOZ, UPPER, HEADZ, rot
from mathutils import Vector
from moves import HIPS_ON, blend, bridge_pose, cycle, ease, jack, knees, lunge, mix, pushup_pose, squat_pose, stand

pi, sin, cos = math.pi, math.sin, math.cos
SIDES = (("L", 1), ("R", -1))
ARM = UPPER + FORE - .006


def spine(p):
    """Where the hips, shoulders and head end up for a half-written pose."""
    r0 = rot(*p.get("pelvis", (0, 0, 0))); r1 = r0 @ rot(*p.get("spine", (0, 0, 0))); r2 = r1 @ rot(*p.get("chest", (0, 0, 0)))
    P = Vector(p["hips"]); s2 = P + r0 @ Vector((0, 0, .92 - HIP)) + r1 @ Vector((0, 0, .16))
    return P, r0, s2, r2


def shoulder(p, k):
    _, _, s, r = spine(p)
    return s + r @ Vector((k * SHOX, 0, SHOZ - 1.08))


def hipjoint(p, k):
    P, r, _, _ = spine(p)
    return P + r @ Vector((k * HIPX, 0, 0))


def reach(p, s, k, way, elbow=None, much=ARM):
    p["hand." + s] = tuple(shoulder(p, k) + Vector(way).normalized() * much)
    if elbow:
        p["elbow." + s] = elbow


def behind_head(p):
    _, _, s2, r = spine(p)
    head = s2 + r @ Vector((0, 0, HEADZ - 1.08))
    for s, k in SIDES:
        p["hand." + s] = tuple(head + r @ Vector((k * .125, .035, .1)))
        p["elbow." + s] = tuple(r @ Vector((k, -.15, .1)))
    return p


def clasp(p):
    _, _, s2, r = spine(p)
    for s, k in SIDES:
        p["hand." + s] = tuple(s2 + r @ Vector((k * .055, -.27, .1)))
        p["elbow." + s] = (k * 1, .1, -.75)
    return p


def half(t):
    """Which side is working, and how far into it."""
    return (1 if t < .5 else -1), cycle((t * 2) % 1, .42, .08, .42)


def flat(p):
    for s, k in SIDES:
        p["fingers." + s], p["palm." + s] = (k * .1, -1, 0), (0, 0, -1)
    return p


# ---- standing ----
def sumo(d):
    p = stand(mix(.36, .36, d), .75)
    p.update({"hips": (0, mix(.0, .1, d), mix(HIP - .075, .47, d)), "pelvis": (mix(.03, .3, d), 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (mix(0, -.2, d), 0, 0)})
    for s, k in SIDES:
        p["knee." + s] = (k * .95, -1, 0)
    return clasp(p)


def sidelunge(t):
    k, d = half(t)
    p = stand(.4, .15)
    p.update({"hips": (k * .27 * d, .2 * d, mix(HIP - .1, .49, d)), "pelvis": (.72 * d, 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (-.4 * d, 0, 0)})
    return clasp(p)


def calf(d):
    a = .62 * d
    p = stand(.09, .05, **HIPS_ON)
    up = .16 * sin(a)
    p["hips"] = (0, -.03 * d, HIP - .008 + up)
    for s, k in SIDES:
        x = p["hand." + s]
        p["hand." + s] = (x[0], x[1] - .03 * d, x[2] + up)
        p["foot." + s] = (k * .09, -.16 * (1 - cos(a)), ANKLE + up)
        p["toes." + s] = (k * .04, -cos(a), -sin(a))
    return p


def jumpsquat(t):
    if t < .42: d, h, w = ease(t / .42), 0, 0
    elif t < .56: d, h, w = 1 - ease((t - .42) / .14), 0, ease((t - .42) / .14)
    elif t < .82: d, h, w = 0, sin(pi * (t - .56) / .26), 1
    else: d, h, w = .35 * sin(pi * (t - .82) / .18), 0, 1 - ease((t - .82) / .18)
    p = squat_pose(d)
    z = .2 * h
    p["hips"] = (p["hips"][0], p["hips"][1], p["hips"][2] + z)
    for s, k in SIDES:
        f = p["foot." + s]; p["foot." + s] = (f[0], f[1], f[2] + z * .97)
        tx = p["toes." + s]; p["toes." + s] = (tx[0], tx[1], -1.3 * h)
        a = p["hand." + s]; back = shoulder(p, k) + Vector((k * .12, .16, -.44))
        p["hand." + s] = mix(tuple(Vector(a) + Vector((0, 0, z))), tuple(back), w)
        p["elbow." + s] = mix(p["elbow." + s], (k * .3, 1, 0), w)
    return p


def buttkick(t):
    p = knees(t)
    a = 2 * pi * t
    p["pelvis"] = (.1, 0, 0)
    for s, k in SIDES:
        u = max(0, k * sin(a)) ** .8
        p["foot." + s] = (k * .1, mix(0, .35, u), mix(ANKLE, .50, u))
        p["toes." + s] = (0, mix(-1, .25, u), mix(0, -1, u))
        p["knee." + s] = (0, -1, -.6 * u)
    return p


def punch(t):
    k, d = (1, sin(pi * t * 2)) if t < .5 else (-1, sin(pi * (t * 2 - 1)))
    d = max(0, d) ** .8
    p = stand(.15, .1)
    p.update({"hips": (0, -.03 * d, HIP - .06), "pelvis": (.06, 0, -k * .2 * d), "chest": (.05, 0, -k * .34 * d), "face": (.06, 0, 0),
              "foot.L": (.15, -.17, ANKLE), "foot.R": (-.15, .19, ANKLE), "toes.L": (.1, -1, 0), "toes.R": (-.45, -1, 0)})
    for s, q in SIDES:
        u = d if q == k else 0
        guard = Vector((q * .12, -.25, 1.24)); far = shoulder(p, q) + Vector((-q * .16, -.95, .0)).normalized() * ARM
        p["hand." + s] = tuple(guard.lerp(far, u))
        p["elbow." + s] = (q * mix(.35, .9, u), .1, -1)
    return p


def crosscrunch(t):
    k, d = half(t)
    F, B = ("L", "R") if k > 0 else ("R", "L")
    p = stand(.11, .08)
    p.update({"hips": (-k * .05 * d, .03 * d, HIP - .015), "pelvis": (.05 * d, 0, 0), "spine": (.22 * d, 0, k * .2 * d), "chest": (.3 * d, k * .12 * d, k * .42 * d), "head": (.05 * d, 0, 0)})
    p["foot." + F] = (k * mix(.11, .04, d), mix(0, -.16, d), mix(ANKLE, .60, d))
    p["toes." + F] = (0, -1, -.4 * d)
    p["knee." + F] = (-k * .12 * d, -1, .2 * d)
    return behind_head(p)


def armcircle(t):
    a = 2 * pi * t
    p = stand(.12, .15)
    for s, k in SIDES:
        reach(p, s, k, (k * .42, -sin(a), -cos(a)), (k * .4, 1, .05))
    return p


def sidebend(t):
    k, d = half(t)
    p = stand(.17, .15)
    p.update({"hips": (-k * .06 * d, 0, HIP - .02), "spine": (0, k * .3 * d, 0), "chest": (0, k * .34 * d, 0), "head": (0, k * .1 * d, 0)})
    for s, q in SIDES:
        low = shoulder(p, q) + Vector((q * .16, -.02, -.47))
        if q == k:
            p["hand." + s] = tuple(low); p["elbow." + s] = (q, .5, 0)
        else:
            a = mix(-1.2, 1.95, d)  # swings out and over the head
            p["hand." + s] = tuple(shoulder(p, q) + Vector((q * cos(a), -.05, sin(a))).normalized() * (ARM - .01)); p["elbow." + s] = (q * .3, 1, 0)
    return p


def fold(d):
    p = stand(.11, .05)
    p.update({"hips": (0, .13 * d, HIP - .012), "pelvis": (1.45 * d, 0, 0), "spine": (.42 * d, 0, 0), "chest": (.38 * d, 0, 0), "head": (.25 * d, 0, 0)})
    for s, k in SIDES:
        a = mix((k * .38, -.05, .8), (k * .15, -.2, .2), d)
        way = Vector(a) - shoulder(p, k)
        p["hand." + s] = tuple(shoulder(p, k) + way.normalized() * min(way.length, ARM))
        p["elbow." + s] = (k * .5, .6, 0)
    return p


# ---- on hands and knees ----
def crawl(hy=.1):
    lift = .27
    p = {"hips": (0, hy, .425), "pelvis": (pi / 2 - lift, 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (-.35, 0, 0)}
    for s, k in SIDES:
        a = shoulder(p, k)
        p["hand." + s] = (k * .2, a.y, max(.045, a.z - ARM)); p["elbow." + s] = (k * .5, 1, 0)
        p["foot." + s] = (k * .1, hy + .34, .065); p["toes." + s] = (0, 1, -.12); p["knee." + s] = (0, -.7, -1)
    return flat(p)


def catcow(d):
    p = crawl()
    hold = {s: p["hand." + s] for s in "LR"}
    base = pi / 2 - .27
    p.update({"hips": (0, .1, .425), "pelvis": (mix(base + .3, base - .42, d), 0, 0), "spine": (mix(-.34, .42, d), 0, 0), "chest": (mix(-.34, .5, d), 0, 0), "head": (mix(-.55, .55, d), 0, 0)})
    for s in "LR":
        p["hand." + s] = hold[s]
    return p


def birddog(t):
    k, d = half(t)
    p = crawl()
    A, L = ("L", "R") if k > 0 else ("R", "L")
    a, h = shoulder(p, k), hipjoint(p, -k)
    far = a + Vector((0, -.5, .06)); p["hand." + A] = mix(p["hand." + A], tuple(far), d)
    p["foot." + L] = mix(p["foot." + L], tuple(h + Vector((0, .69, .06))), d)
    p["toes." + L] = (0, 1, mix(-.12, -.9, d)); p["elbow." + A] = mix(p["elbow." + A], (k, 0, -.4), d); p["knee." + L] = (0, -.7 + .5 * d, -1)
    return p


def kneepush(d):
    sz = mix(.55, .22, d); total = .36 + SHOZ - HIP
    ang = math.asin((sz - .06) / total); hy = .05
    p = {"hips": (0, hy, .06 + .36 * sin(ang)), "pelvis": (pi / 2 - ang, 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (-.4, 0, 0)}
    ky = hy + .36 * cos(ang)
    for s, k in SIDES:
        p["hand." + s] = (k * .27, shoulder(p, k).y + .02, .045); p["elbow." + s] = (k * .75, .9, .25)
        p["foot." + s] = (k * .05, ky + .2, .06 + .27); p["knee." + s] = (0, -.3, -1); p["toes." + s] = (0, .75, .6)
    return flat(p)


def climber(t):
    k, d = (1, max(0, sin(2 * pi * t))) if t < .5 else (-1, max(0, -sin(2 * pi * t)))
    d **= .8
    p = pushup_pose(0)
    F = "L" if k > 0 else "R"
    h = Vector(p["hips"]); f = p["foot." + F]
    p["hips"] = (0, h.y, h.z + .035 * d)
    p["foot." + F] = (k * .09, mix(f[1], h.y - .02, d), f[2] + .03 * sin(pi * d) + .02 * d)
    p["knee." + F] = (k * .1, mix(-.2, -1, d), mix(-1, -.25, d)); p["toes." + F] = (0, -.6 * d - .3, -1)
    return p


def dog(d):
    a = crawl()
    p = {"hips": (0, .0, .67), "pelvis": (pi / 2 + .70, 0, 0), "spine": (0, 0, 0), "chest": (.03, 0, 0), "head": (.12, 0, 0)}
    for s, k in SIDES:
        q = shoulder(p, k); p["hand." + s] = (k * .2, q.y - math.sqrt(max(0, ARM ** 2 - (q.z - .045) ** 2)), .045); p["elbow." + s] = (k, .4, .3)
        p["foot." + s] = (k * .1, .385, ANKLE + .015); p["toes." + s] = (0, -1, -.1); p["knee." + s] = (0, -1, 0)
    p = flat(p)
    q = blend(a, p, d)
    for s, k in SIDES:  # the hands stay where they are
        w = shoulder(q, k); far = Vector(p["hand." + s]); way = far - w
        q["hand." + s] = tuple(w + way.normalized() * min(way.length, ARM)) if d > .25 else mix(a["hand." + s], tuple(w + way.normalized() * min(way.length, ARM)), d / .25)
        q["toes." + s] = (0, mix(1, -1, ease(d * 1.6)), mix(-.12, -.1, d) - 1.2 * sin(pi * ease(d * 1.6)))
        q["foot." + s] = (k * .1, mix(a["foot." + s][1], .385, d), mix(.065, ANKLE + .015, d) + .07 * sin(pi * ease(d * 1.6)))
    return q


def child(d):
    up = {"hips": (0, .02, .42), "pelvis": (0, 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (0, 0, 0)}
    dn = {"hips": (0, .02, .265), "pelvis": (1.72, 0, 0), "spine": (.05, 0, 0), "chest": (.05, 0, 0), "head": (.22, 0, 0)}
    p = blend(up, dn, d)
    for s, k in SIDES:
        a = shoulder(p, k)
        p["hand." + s] = mix((k * .3, -.16, a.z - .46), (k * .17, a.y - .48, .045), d) if d < 1 else (k * .17, a.y - .48, .045)
        way = Vector(p["hand." + s]) - a; p["hand." + s] = tuple(a + way.normalized() * min(way.length, ARM))
        p["elbow." + s] = (k, .3, .2); p["fingers." + s] = (0, -1, mix(-1, 0, d)); p["palm." + s] = (-k * (1 - d), 0, -max(d, .05))
        p["foot." + s] = (k * .09, mix(.36, .1, d), .065); p["toes." + s] = (0, 1, -.1); p["knee." + s] = (k * .25, -1, -.6)
    return p


# ---- lying ----
def superman(d):
    p = {"hips": (0, 0, .115), "pelvis": (pi / 2 - .04 * d, 0, 0), "spine": (-.2 * d, 0, 0), "chest": (-.28 * d, 0, 0), "head": (mix(-.1, -.2, d), 0, 0)}
    for s, k in SIDES:
        reach(p, s, k, (k * .12, -1, mix(-.13, .28, d)), (k, 0, .5), .5)
        h = hipjoint(p, k); p["foot." + s] = tuple(h + Vector((k * .02, .69, mix(-.05, .15, d)))); p["toes." + s] = (0, 1, -.15); p["knee." + s] = (0, 0, -1)
    return flat(p)


def cobra(d):
    p = {"hips": (0, 0, .115), "pelvis": (pi / 2 - .22 * d, 0, 0), "spine": (-.42 * d, 0, 0), "chest": (-.46 * d, 0, 0), "head": (mix(.0, -.12, d), 0, 0)}
    end = {"hips": (0, 0, .115), "pelvis": (pi / 2 - .22, 0, 0), "spine": (-.42, 0, 0), "chest": (-.46, 0, 0)}
    for s, k in SIDES:
        y = shoulder(end, k).y
        p["hand." + s] = (k * .235, y - .06, .045); p["elbow." + s] = (k * .35, 1, .35)
        h = hipjoint(p, k); p["foot." + s] = (k * .09, h.y + .69, .065); p["toes." + s] = (0, 1, -.1); p["knee." + s] = (0, 0, -1)
    return flat(p)


def on_back(curl=0, twist=0):
    return {"hips": (0, 0, .125), "pelvis": (-pi / 2 + .06, 0, 0), "spine": (curl * .5, 0, twist * .4), "chest": (curl * .55, 0, twist), "head": (.12 + curl * .12, 0, 0)}


def crunch(d):
    p = on_back(.62 * d)
    for s, k in SIDES:
        p["foot." + s] = (k * .12, -.4, ANKLE); p["toes." + s] = (k * .1, -1, 0); p["knee." + s] = (0, -.2, 1)
    return behind_head(p)


def legraise(d):
    a = mix(.12, 1.42, d)
    p = on_back()
    for s, k in SIDES:
        h = hipjoint(p, k); p["foot." + s] = tuple(h + Vector((-k * .05, -cos(a), sin(a))) * .695); p["toes." + s] = (0, sin(a) - .5 * cos(a), cos(a) + .5 * sin(a)); p["knee." + s] = (0, sin(a), cos(a))
        w = shoulder(p, k); p["hand." + s] = (k * .33, w.y - .44, .05); p["elbow." + s] = (k, 0, .1); p["fingers." + s], p["palm." + s] = (0, -1, 0), (0, 0, -1)
    return p


def bicycle(t):
    c = cos(2 * pi * t)  # 1: left knee in, -1: right knee in
    p = on_back(.62, .42 * c)
    for s, k in SIDES:
        u = .5 + .5 * k * c
        h = hipjoint(p, k)
        out, inn = h + Vector((0, -.66, .19)), h + Vector((0, -.2, .27))
        q = out.lerp(inn, u); q.z += .07 * sin(pi * u)
        p["foot." + s] = tuple(q); p["knee." + s] = (0, mix(.2, .8, u), 1); p["toes." + s] = (0, mix(-.8, -1, u), mix(.7, .35, u))
    return behind_head(p)


def plank_in(d):
    from moves import plank
    p = plank(0)
    ay = p["foot.L"][1]
    low = dict(p)
    low["hips"] = (0, p["hips"][1], p["hips"][2] - .05)
    q = {**p, "hips": mix((0, p["hips"][1] - .0, .33), p["hips"], d), "pelvis": mix((pi / 2 - .02, 0, 0), p["pelvis"], d)}
    for s, k in SIDES:
        q["foot." + s] = mix((k * .075, ay - .07, .13), p["foot." + s], d); q["knee." + s] = (0, -.2, -1)
        a = shoulder(q, k); q["hand." + s] = (k * .14, a.y - .23, .062)
    return q


# ---- yoga ----
def warrior(d):
    p = stand(.55, .3)
    p.update({"hips": (.10 * d, 0, mix(.60, .50, d)), "pelvis": (0, 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (0, 0, 1.15 * d)})
    p["foot.L"], p["foot.R"] = (.55, 0, ANKLE), (-.55, 0, ANKLE)
    p["toes.L"], p["toes.R"] = (1, -.35, 0), (-.35, -1, 0); p["knee.L"], p["knee.R"] = (1, -.35, .1), (-.3, -1, 0)
    for s, k in SIDES:
        a = mix(-1.25, .0, d); reach(p, s, k, (k * cos(a), -.03, sin(a)), (k * .2, 1, 0))
    return p


def tree(d):
    p = stand(.1, .12)
    p.update({"hips": (-.045 * d, 0, HIP - .006), "head": (0, 0, 0)})
    p["foot.R"] = (-.1, 0, ANKLE); p["foot.L"] = mix((.1, 0, ANKLE), (.0, -.035, .50), d)
    p["foot.L"] = (p["foot.L"][0] + .16 * sin(pi * d), p["foot.L"][1] - .06 * sin(pi * d), p["foot.L"][2])
    p["toes.L"] = mix((.12, -1, 0), (.12, -.35, -1), d); p["knee.L"] = mix((.12, -1, 0), (1, -.28, .1), d)
    for s, k in SIDES:
        a = mix(-1.25, 1.40, d); reach(p, s, k, (k * mix(cos(a), -.26, max(0, d * 2 - 1)), -.06, sin(a)), (k, .3, .1), ARM - .035 * d)
    return p


def chair(d):
    p = squat_pose(.74 * d)
    p.update({"pelvis": (.5 * d, 0, 0), "spine": (-.06 * d, 0, 0), "chest": (-.06 * d, 0, 0), "head": (-.15 * d, 0, 0)})
    for s, k in SIDES:
        a = mix(-1.35, .98, d); reach(p, s, k, (k * .12, -cos(a), sin(a)), (k * .6, .5, 0))
    return p


def triangle(d):
    p = stand(.5, .3)
    p.update({"hips": (-.10 * d, 0, .645), "pelvis": (0, .52 * d, 0), "spine": (0, .36 * d, 0), "chest": (0, .34 * d, 0), "head": (0, .1 * d, 0)})
    p["foot.L"], p["foot.R"] = (.5, 0, ANKLE), (-.5, 0, ANKLE); p["toes.L"], p["toes.R"] = (1, -.4, 0), (-.3, -1, 0); p["knee.L"], p["knee.R"] = (.6, -1, 0), (-.2, -1, 0)
    low = Vector((.47, -.12, .30)) - shoulder(p, 1)
    for s, k in SIDES:
        if d < 1: a = mix(-1.25, 0, min(1, d * 2)); way = Vector((k * cos(a), -.03, sin(a)))
        u = ease(max(0, d * 2 - 1)); far = low.normalized() if k > 0 else Vector((-.05, 0, 1)); start = Vector((k, -.03, 0))
        w = way if d < .5 else start.lerp(far, u); reach(p, s, k, w, (k * .2, 1, 0), min(ARM, low.length) if k > 0 and d > .97 else ARM)
    return p


# ---- pilates ----
def legs_up(p, a):
    for s, k in SIDES:
        h = hipjoint(p, k); p["foot." + s] = tuple(h + Vector((-k * .06, -cos(a), sin(a))) * .695); p["toes." + s] = (0, -cos(a) + .2 * sin(a), sin(a) + .2 * cos(a)); p["knee." + s] = (0, sin(a), cos(a))
    return p


def hundred(d):
    p = legs_up(on_back(.62 * d), mix(.12, .82, d))
    for s, k in SIDES:
        reach(p, s, k, (k * .1, -1, mix(-.06, -.16, d)), (k, 0, .4), ARM); p["fingers." + s], p["palm." + s] = (0, -1, 0), (0, 0, -1)
    return p


def teaser(d):
    p = on_back(); p.update({"pelvis": (mix(-pi / 2 + .06, -.66, d), 0, 0), "spine": (.12 * sin(pi * d), 0, 0), "chest": (.14 * sin(pi * d), 0, 0), "head": (.1, 0, 0), "hips": (0, 0, mix(.125, .13, d))})
    legs_up(p, mix(.12, .80, d))
    for s, k in SIDES:
        a = mix(3.0, .42, d); reach(p, s, k, (k * .12, -cos(a), sin(a)), (k * .8, .2, -.4)); p["fingers." + s], p["palm." + s] = (0, -1, .3), (0, 0, -1)
    return p


def rollup(d):
    u = sin(pi * min(1, d))
    p = on_back(); p.update({"pelvis": (mix(-pi / 2 + .06, .34, d), 0, 0), "spine": (mix(0, .42, d) + .25 * u, 0, 0), "chest": (mix(0, .45, d) + .2 * u, 0, 0), "head": (mix(.1, .3, d), 0, 0)})
    legs_up(p, -.03)
    for s, k in SIDES:
        a = mix(3.05, -.12, ease(min(1, d * 1.25))); reach(p, s, k, (k * .14, -cos(a), sin(a)), (k * .7, .3, .4)); p["fingers." + s], p["palm." + s] = (0, -cos(a), sin(a)), (0, -sin(a), -abs(cos(a)) - .1)
    return p


def swim(t):
    a = sin(2 * pi * t); p = superman(.78)
    for s, k in SIDES:
        u = .5 + .5 * k * a; v = 1 - u  # the left arm rises with the right leg
        reach(p, s, k, (k * .12, -1, mix(-.02, .42, u)), (k, 0, .5), .5)
        h = hipjoint(p, k); p["foot." + s] = tuple(h + Vector((k * .02, .68, mix(-.02, .24, v))))
    return flat(p)


# ---- for the little ones ----
def leap(t, low, top, high):
    """Down, up, in the air, and landing: the same timing as a jump squat."""
    if t < .42: d, h, w = ease(t / .42), 0, 0
    elif t < .56: d, h, w = 1 - ease((t - .42) / .14), 0, ease((t - .42) / .14)
    elif t < .82: d, h, w = 0, sin(pi * (t - .56) / .26), 1
    else: d, h, w = .35 * sin(pi * (t - .82) / .18), 0, 1 - ease((t - .82) / .18)
    up = stand(.17, .3, **{"pelvis": (0, 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (0, 0, 0)})
    p = blend(blend(up, low, d), top, w * (.35 + .65 * h) if t < .82 else w * .35)
    z = high * h; p["hips"] = (p["hips"][0], p["hips"][1], p["hips"][2] + z)
    for s, k in SIDES:
        f = p["foot." + s]; p["foot." + s] = (f[0], f[1], f[2] + z); x = p["toes." + s]; p["toes." + s] = (x[0], x[1], x[2] - .9 * h)
        a = p["hand." + s]; q = shoulder(p, k); way = Vector((a[0], a[1], a[2] + z)) - q; p["hand." + s] = tuple(q + way.normalized() * min(way.length, ARM))
    return p


def star(t):
    low = squat_pose(.85)
    for s, k in SIDES: low["hand." + s] = (k * .16, -.2, .52)
    return leap(t, low, jack(.5), .16)


def frog(t):
    low = stand(.3, .8, **{"hips": (0, .14, .31), "pelvis": (.62, 0, 0), "spine": (.12, 0, 0), "chest": (.1, 0, 0), "head": (-.55, 0, 0)})
    for s, k in SIDES: low["hand." + s] = (k * .1, -.27, .06); low["knee." + s] = (k * 1.1, -.8, .2); low["elbow." + s] = (k * .5, .6, 0)
    top = stand(.2, .5, **{"pelvis": (0, 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (-.1, 0, 0)})
    for s, k in SIDES: top["hand." + s] = (k * .36, -.08, 1.62)
    return leap(t, low, top, .2)


# name: (pose, turn in degrees, width, height, picture size in metres, middle x, middle z)
TALL, WIDE = (480, 608), (640, 416)
STAGED = {
    "squat": (squat_pose, 52, *TALL, 1.95, 0, .86), "sumo": (sumo, 24, *TALL, 1.95, 0, .86), "calf": (calf, 62, *TALL, 2.0, 0, .92), "fold": (fold, 72, *TALL, 1.95, .05, .86),
    "pushup": (pushup_pose, 66, *WIDE, 1.95, .1, .42), "kneepush": (kneepush, 66, *WIDE, 1.75, .02, .42), "bridge": (bridge_pose, 66, *WIDE, 1.75, -.05, .4),
    "crunch": (crunch, 66, *WIDE, 1.75, -.05, .42), "legraise": (legraise, 70, *WIDE, 1.85, -.05, .5), "superman": (superman, 66, *WIDE, 2.05, .05, .4), "cobra": (cobra, 66, *WIDE, 1.95, .1, .42),
    "catcow": (catcow, 72, *WIDE, 1.75, .1, .42), "dog": (dog, 72, *WIDE, 1.95, .1, .46), "child": (child, 66, *WIDE, 2.05, .1, .62), "plank": (plank_in, 66, *WIDE, 1.95, .1, .42),
    "warrior": (warrior, 0, *TALL, 2.55, .09, .98), "tree": (tree, 0, *TALL, 2.2, 0, 1.02), "chair": (chair, 60, *TALL, 2.15, 0, .95), "triangle": (triangle, 0, *TALL, 2.35, .04, .95),
    "hundred": (hundred, 68, *WIDE, 1.9, -.05, .45), "teaser": (teaser, 70, *WIDE, 2.0, -.05, .56), "rollup": (rollup, 70, *WIDE, 2.35, .1, .6),
}
LOOPED = {
    "lunge": (lunge, 68, *TALL, 1.95, 0, .86), "sidelunge": (sidelunge, 8, *TALL, 1.95, 0, .86), "jack": (jack, 0, *TALL, 2.15, 0, 1.0), "knees": (knees, 38, *TALL, 1.95, 0, .88), "buttkick": (buttkick, 58, *TALL, 1.95, 0, .88),
    "jumpsquat": (jumpsquat, 52, *TALL, 2.2, 0, .98), "punch": (punch, 42, *TALL, 1.95, 0, .86), "crosscrunch": (crosscrunch, 22, *TALL, 1.95, 0, .88), "armcircle": (armcircle, 34, *TALL, 2.15, 0, .98), "sidebend": (sidebend, 0, *TALL, 2.15, 0, .98),
    "birddog": (birddog, 66, *WIDE, 2.15, .08, .46), "climber": (climber, 66, *WIDE, 1.95, .1, .42), "bicycle": (bicycle, 62, *WIDE, 1.85, -.05, .42),
    "swim": (swim, 66, *WIDE, 2.25, .05, .42), "star": (star, 0, *TALL, 2.25, 0, 1.02), "frog": (frog, 24, *TALL, 2.2, 0, .98),
}
