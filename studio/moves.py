"""Every movement in the app, as a pose for each moment t from 0 to 1. Clips loop unless listed in ONCE."""
import math

from cast import ANKLE, HIP, HIPX

pi = math.pi
sin, cos = math.sin, math.cos


def mix(a, b, t):
    if isinstance(a, (int, float)):
        return a + (b - a) * t
    return tuple(mix(x, y, t) for x, y in zip(a, b))


def ease(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def blend(a, b, t):
    """In-between of two poses. Both must use the same keys, or the key is taken from whichever has it."""
    return {k: mix(a[k], b[k], t) if k in a and k in b else a.get(k, b.get(k)) for k in {**a, **b}}


def stand(w=.13, out=.18, **kw):
    p = {"hips": (0, 0, HIP - .006), "foot.L": (w, .0, ANKLE), "foot.R": (-w, .0, ANKLE), "toes.L": (out, -1, 0), "toes.R": (-out, -1, 0),
         "knee.L": (out, -1, 0), "knee.R": (-out, -1, 0), "hand.L": (.40, -.05, .80), "hand.R": (-.40, -.05, .80),
         "elbow.L": (.75, .8, 0), "elbow.R": (-.75, .8, 0)}
    return {**p, **kw}


HIPS_ON = {"hand.L": (.285, -.06, .93), "hand.R": (-.285, -.06, .93), "elbow.L": (1, .45, 0), "elbow.R": (-1, .45, 0)}


def squat_pose(d, good=True):
    """d: 0 standing, 1 thighs level with the floor."""
    up = stand(.17, .32, **{"hand.L": (.17, -.36, 1.14), "hand.R": (-.17, -.36, 1.14), "elbow.L": (.6, .3, -1), "elbow.R": (-.6, .3, -1)})
    if good:  # hips back, heels down, chest up
        dn = stand(.17, .32, **{"hips": (0, .25, .455), "pelvis": (.62, 0, 0), "spine": (-.1, 0, 0), "chest": (-.1, 0, 0), "head": (-.3, 0, 0),
                                "hand.L": (.15, -.52, .98), "hand.R": (-.15, -.52, .98), "knee.L": (.42, -1, 0), "knee.R": (-.42, -1, 0), "elbow.L": (.6, .3, -1), "elbow.R": (-.6, .3, -1)})
        up = {**up, "pelvis": (0, 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (0, 0, 0)}
    else:  # heels lift, knees shoot forward and cave in, back rounds
        h = .085
        dn = stand(.12, .02, **{"hips": (0, .04, .50), "pelvis": (.5, 0, 0), "spine": (.38, 0, 0), "chest": (.32, 0, 0), "head": (.05, 0, 0),
                                "foot.L": (.14, .0, ANKLE + h), "foot.R": (-.14, 0, ANKLE + h), "toes.L": (.1, -1, -.72), "toes.R": (-.1, -1, -.72),
                                "hand.L": (.2, -.42, .72), "hand.R": (-.2, -.42, .72), "knee.L": (-.32, -1, 0), "knee.R": (.32, -1, 0), "elbow.L": (.6, .3, -1), "elbow.R": (-.6, .3, -1)})
        up = {**up, "pelvis": (0, 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (0, 0, 0)}
    return blend(up, dn, d)


def cycle(t, down=.4, hold=.1, up=.36):
    """Slow down, short hold, drive up, short rest."""
    if t < down:
        return ease(t / down)
    if t < down + hold:
        return 1
    if t < down + hold + up:
        return 1 - ease((t - down - hold) / up)
    return 0


def squat(t): return squat_pose(cycle(t))
def squat_wrong(t): return squat_pose(cycle(t), False)


def jack(t):
    d = .5 - .5 * cos(2 * pi * t)
    hop = .055 * abs(sin(2 * pi * t))
    a = mix(-1.28, 1.24, d)  # arm angle above level
    sh, R = (.205, 1.2), .5
    f = mix(.07, .3, d)
    p = stand(f, .3)
    z = HIP - .02 - .065 * d + hop
    dz = z - (HIP - .006)
    for s, k in (("L", 1), ("R", -1)):
        p["hand." + s] = (k * (sh[0] + R * cos(a)), -.05, sh[1] + dz + R * sin(a))
        p["elbow." + s] = (k * .2, .5, -1 if d < .5 else 1) if False else (k * .2, 1, 0)
        p["foot." + s] = (k * f, 0, ANKLE + hop * .85)
        p["toes." + s] = (k * .3, -1, -.5 * hop / .055)
    p["hips"] = (0, 0, z)
    return p


def floor_line(shoulder_z, ankle=(.07, .13), hips=0.0, body=None):
    """A straight body from shoulders to heels, head towards -Y. Returns pelvis position and lean."""
    L = 1.215 - HIP  # hip to shoulder
    legs = HIP - ANKLE - .004
    total = L + legs
    az = ankle[1]
    s = (shoulder_z - az) / total
    ang = math.asin(s)  # rise of the body above level
    y0 = legs * cos(ang)
    return ang, legs, L, az


def pushup_pose(d, good=True):
    """d: 0 arms straight, 1 chest near the floor."""
    sz = mix(.565, .235, d)
    ang, legs, L, az = floor_line(sz, (.07, .15))
    hy = .02
    hips = (0, hy, az + legs * sin(ang))
    ay = hy + legs * cos(ang)
    lean = pi / 2 - ang
    sag = 0 if good else mix(.05, .16, d)
    if not good:
        hips = (0, hy, hips[2] - sag * .5)
        lean += -.28 * sag / .16
    shoulder_y = hy - L * cos(ang)
    p = {"hips": hips, "pelvis": (lean, 0, 0), "spine": (0 if good else -.1, 0, 0), "chest": (0 if good else -.12, 0, 0), "head": (-.42 if good else .3, 0, 0)}
    for s, k in (("L", 1), ("R", -1)):
        p["hand." + s] = (k * (.27 if good else .36), shoulder_y + .02, .045)
        p["fingers." + s] = (k * .12, -1, 0)
        p["palm." + s] = (0, 0, -1)
        p["elbow." + s] = (k * (.75 if good else 1), .9 if good else 0, .25)
        p["foot." + s] = (k * .075, ay, az)
        p["toes." + s] = (0, -.3, -1)
        p["knee." + s] = (0, -.2, -1)
    return p


def pushup(t): return pushup_pose(cycle(t))
def pushup_wrong(t): return pushup_pose(cycle(t), False)


def plank(t):
    b = sin(2 * pi * t)
    ang, legs, L, az = floor_line(.33, (.07, .15))
    hy = .02
    sy = hy - L * cos(ang)
    p = {"hips": (0, hy, az + legs * sin(ang) + .003 * b), "pelvis": (pi / 2 - ang, 0, 0), "spine": (.012 * b, 0, 0), "chest": (0, 0, 0), "head": (-.36, .03 * b, 0)}
    for s, k in (("L", 1), ("R", -1)):
        p["hand." + s] = (k * .14, sy - .23, .062)
        p["elbow." + s] = (k * .12, .4, -1)
        p["fingers." + s] = (0, -1, 0)
        p["palm." + s] = (-k, 0, 0)
        p["foot." + s] = (k * .075, hy + legs * cos(ang), az)
        p["toes." + s] = (0, -.3, -1)
        p["knee." + s] = (0, -.2, -1)
    return p


def lunge_pose(d, k, good=True):
    """k: 1 steps the left leg forward, -1 the right."""
    F, B = ("L", "R") if k > 0 else ("R", "L")
    p = stand(.09, .06, **HIPS_ON)
    p["hips"] = (0, mix(0, -.02 if good else -.16, d), mix(HIP - .012, .475, d))
    p["pelvis"] = (mix(0, .06 if good else .45, d), 0, 0)
    p["chest"] = (0, 0, 0) if good else (.25 * d, 0, 0)
    for s in "LR":
        x = p["hand." + s]
        p["hand." + s] = (x[0], x[1] + p["hips"][1] - (0 if good else .1 * d), x[2] + p["hips"][2] - HIP - (0 if good else .02 * d))
    kf = 1 if k > 0 else -1
    lift = .1 * sin(pi * min(1, d * 1.0)) * (1 if d < 1 else 0)
    p["foot." + F] = (kf * .1, mix(0, -.36 if good else -.24, d), ANKLE + lift)
    p["foot." + B] = (-kf * .1, mix(0, .40, d), ANKLE + mix(0, .10, d))
    p["toes." + B] = (0, -1, mix(0, -1.25, d))
    p["knee." + F] = (kf * .05 if good else -kf * .3, -1, 0)
    p["knee." + B] = (-kf * .05, -1, -.6 * d)
    return p


def lunge(t):
    k = 1 if t < .5 else -1
    return lunge_pose(cycle((t * 2) % 1, .4, .1, .4), k)


def lunge_wrong(t):
    k = 1 if t < .5 else -1
    return lunge_pose(cycle((t * 2) % 1, .4, .1, .4), k, False)


def knees(t):
    """Running on the spot, thighs up to level."""
    p = stand(.1, .05)
    a = 2 * pi * t
    p["hips"] = (0, .02, HIP - .025 + .035 * abs(sin(a)))
    p["pelvis"] = (.06, 0, 0)
    p["chest"] = (0, 0, .16 * sin(a))
    for s, k in (("L", 1), ("R", -1)):
        u = max(0, k * sin(a)) ** .8
        p["foot." + s] = (k * .1, mix(0, -.17, u), ANKLE + .45 * u + .02 * (1 - u))
        p["toes." + s] = (0, -1, -.35 * u)
        p["knee." + s] = (k * .05, -1, .15)
        v = -k * sin(a)
        p["hand." + s] = (k * .27, -.16 - .2 * v, 1.05 + .16 * v)
        p["elbow." + s] = (k * .35, 1, -.5)
    return p


def bridge_pose(d):
    """Lying on the back, hips lifted. Feet towards -Y, front of the body faces up."""
    hz, sz = mix(.2, .365, d), .235
    L = 1.215 - HIP
    lift = math.asin(max(-.1, min(.9, (hz - sz) / L)))
    p = {"hips": (0, 0, hz), "pelvis": (-(pi / 2 + lift), 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "head": (.16 + lift, 0, 0)}
    sy = L * cos(lift)
    for s, k in (("L", 1), ("R", -1)):
        p["hand." + s] = (k * .36, sy - .44, .05)
        p["elbow." + s] = (k, 0, .1)
        p["fingers." + s] = (0, -1, 0)
        p["palm." + s] = (0, 0, -1)
        p["foot." + s] = (k * .13, -.40, ANKLE)
        p["toes." + s] = (k * .1, -1, 0)
        p["knee." + s] = (k * .05, -.2, 1)
    return p


def bridge(t): return bridge_pose(cycle(t))


# ---- acting ----

def idle(t):
    b = sin(2 * pi * t)
    p = stand(**HIPS_ON)
    p["hips"] = (.012 * sin(2 * pi * t), 0, HIP - .008 + .004 * b)
    p["spine"] = (-.015 * b, 0, 0)
    p["chest"] = (-.02 - .012 * b, 0, 0)
    p["shrug"] = .006 * b
    p["head"] = (.02 * sin(4 * pi * t), .035 * sin(2 * pi * t), .06 * sin(2 * pi * t))
    return p


def talk(t):
    a = 2 * pi * t
    p = stand()
    p["hips"] = (.018 * sin(a), 0, HIP - .008 + .005 * sin(2 * a))
    p["chest"] = (-.03, .03 * sin(a), .09 * sin(a))
    p["head"] = (.05 * sin(3 * a), .06 * sin(a + .5), .1 * sin(a))
    p["hand.R"] = (-.36 + .04 * sin(2 * a), -.34 - .03 * sin(a), 1.14 + .07 * sin(2 * a))
    p["elbow.R"] = (-.7, .6, -.7)
    p["fingers.R"], p["palm.R"] = (-.25, -.45, .9), (.5, -.9, -.2)
    p["hand.L"], p["elbow.L"] = HIPS_ON["hand.L"], HIPS_ON["elbow.L"]
    return p


def point(t):
    """Points straight at you."""
    j = sin(4 * pi * t) * .012
    p = stand(**HIPS_ON)
    p["hips"] = (0, -.02, HIP - .012)
    p["pelvis"] = (.05, 0, 0)
    p["chest"] = (.03, 0, .26)
    p["face"] = (.05, .05, -.02)
    p["hand.R"] = (-.17, -.55 - j, 1.27 + j)
    p["elbow.R"] = (-.6, 0, -1)
    return p


def cheer(t):
    a = 2 * pi * t
    h = abs(sin(a))
    p = stand(.17, .3)
    dz = .1 * h - .05 * (1 - h)
    p["hips"] = (0, 0, HIP - .012 + dz)
    p["chest"] = (-.1, 0, .06 * sin(a))
    p["head"] = (-.1, 0, 0)
    for s, k in (("L", 1), ("R", -1)):
        p["foot." + s] = (k * .17, 0, ANKLE + max(0, dz) * .95)
        p["toes." + s] = (k * .3, -1, -4 * max(0, dz))
        p["hand." + s] = (k * (.36 - .03 * h), -.08, 1.62 + dz + .03 * h)
        p["elbow." + s] = (k, .2, -.1)
        p["fingers." + s], p["palm." + s] = (k * .1, 0, 1), (0, -1, 0)
    return p


def flex(t):
    b = sin(4 * pi * t)
    p = stand(.16, .3)
    p["chest"] = (-.1, 0, 0)
    p["face"] = (0, .1 * sin(2 * pi * t), .35 * sin(2 * pi * t))
    for s, k in (("L", 1), ("R", -1)):
        p["hand." + s] = (k * (.285 + .01 * b), -.05, 1.475 - .015 * b)
        p["elbow." + s] = (k, .1, -.05)
    return p


def facepalm(t):
    a = 2 * pi * t
    p = stand(**HIPS_ON)
    p["head"] = (.3, .02, .13 * sin(2 * a) * .6)
    p["chest"] = (.06, 0, 0)
    p["hand.R"] = (-.075, -.27, 1.55)
    p["elbow.R"] = (-1, -.6, -1)
    p["fingers.R"], p["palm.R"] = (.75, -.05, .65), (0, 1, 0)
    return p


def hear(t):
    """A hand behind the ear."""
    a = 2 * pi * t
    p = stand(**HIPS_ON)
    p["chest"] = (.1, -.08, .22)
    p["face"] = (.05, -.2 + .02 * sin(a), .34)
    p["hand.R"] = (-.31, -.13, 1.45 + .006 * sin(a))
    p["elbow.R"] = (-1, .2, -.5)
    p["fingers.R"], p["palm.R"] = (.25, .05, 1), (.3, -1, 0)
    return p


def wave(t):
    a = 4 * pi * t
    p = stand(**HIPS_ON)
    p["head"] = (0, .1, 0)
    p["chest"] = (0, -.05, 0)
    p["hand.R"] = (-.46 + .06 * sin(a), -.1, 1.55)
    p["elbow.R"] = (-1, .2, -.8)
    p["fingers.R"], p["palm.R"] = (.35 * sin(a), 0, 1), (0, -1, 0)
    return p


def tired(t):
    """Hands on knees, catching breath."""
    b = sin(2 * pi * t)
    p = stand(.17, .2, **{"hand.L": (.18, -.22, .56), "hand.R": (-.18, -.22, .56), "elbow.L": (1, .2, .2), "elbow.R": (-1, .2, .2)})
    p["hips"] = (0, .16, .69)
    p["pelvis"] = (.75, 0, 0)
    p["spine"] = (.2 + .05 * b, 0, 0)
    p["chest"] = (.12 + .05 * b, 0, 0)
    p["head"] = (-.55 + .06 * b, 0, 0)
    p["shrug"] = .012 * b
    return p


# clip name: (function, seconds)
CLIPS = {
    "idle": (idle, 3.2), "talk": (talk, 2.8), "point": (point, 1.6), "cheer": (cheer, 1.1), "flex": (flex, 2.4), "facepalm": (facepalm, 2.6),
    "hear": (hear, 2.4), "wave": (wave, 1.4), "tired": (tired, 1.7),
    "squat": (squat, 3.0), "jack": (jack, 1.1), "pushup": (pushup, 2.8), "plank": (plank, 3.0), "lunge": (lunge, 5.2), "knees": (knees, .8), "bridge": (bridge, 3.0),
    "squat_wrong": (squat_wrong, 3.0), "pushup_wrong": (pushup_wrong, 2.8), "lunge_wrong": (lunge_wrong, 5.2),
}
