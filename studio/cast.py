"""Models the Ek Aur cast in Blender: every shape, bone and face control is made here in code.

Characters face -Y, up is +Z, units are metres. +X is the character's left.
Used by build.py, which animates them, renders the footage and exports the 3D files for the app.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

INK = "#14101C"

CAST = {
    # the strict, funny head coach
    "ustad": dict(
        skin="#B9713F", top="#FFB21A", pants="#23306F", stripe="#FFF3DA", shoe="#F2382C", sole="#FFF3DA", hair="#1B1620",
        band="#F2382C", chest=(.245, .185), belly=(.215, .19), arm=.078, fore=.064, leg=.098, calf=.07, head=(.185, .18, .2),
        moustache=True, headband=True, whistle=True, hairstyle="crop", sleeve=False),
    # warm, sharp-tongued aunty
    "chachi": dict(
        skin="#A9663A", top="#12A594", pants="#5B2A86", stripe="#FFB21A", shoe="#FFF3DA", sole="#F2382C", hair="#2A1D26",
        band="#FF6FA3", chest=(.2, .165), belly=(.22, .185), arm=.062, fore=.05, leg=.1, calf=.068, head=(.175, .172, .19),
        bun=True, bindi=True, glasses=True, hairstyle="parted", sleeve=True, tunic=True, scarf=True),
    # the learner, who makes every beginner's mistake
    "golu": dict(
        skin="#C98A57", top="#FF6B3D", pants="#2B7BE4", stripe="#FFF3DA", shoe="#FFF3DA", sole="#FFB21A", hair="#3A2218",
        band="#FFF3DA", chest=(.2, .175), belly=(.25, .235), arm=.066, fore=.055, leg=.102, calf=.07, head=(.19, .182, .188),
        headband=True, hairstyle="mop", sleeve=True, shorts=True),
}

# a faceless figure in natural proportions: the image model copies its pose
CAST["guide"] = dict(
    skin="#C9C9CF", top="#8F8F9A", pants="#5C5C66", stripe="#5C5C66", shoe="#E8E8EC", sole="#E8E8EC", hair="#5C5C66", band="#C9C9CF",
    chest=(.19, .125), belly=(.15, .115), arm=.052, fore=.042, leg=.085, calf=.056, head=(.088, .105, .128), sleeve=True, plain=True)

CAST["man"] = dict(CAST["guide"], skin="#E8B48F", top="#17161A", pants="#1D1C21", stripe="#1D1C21", shoe="#F4F4F6", sole="#FFFFFF", band="#E8B48F", chest=(.2, .125))
CAST["woman"] = dict(CAST["guide"], skin="#F0C0A0", top="#0E7F80", pants="#17161A", stripe="#17161A", shoe="#F4F4F6", sole="#FFFFFF", band="#F0C0A0", chest=(.165, .115), belly=(.125, .1), arm=.043, fore=.035)
# Mini, for Kids mode: the same skeleton in her clothes. films.py puts her own big head on it
CAST["mini"] = dict(CAST["guide"], skin="#D99B6C", top="#FFD21F", pants="#2F6FC4", stripe="#2F6FC4", shoe="#E0261C", sole="#FFFFFF", hair="#17120F", band="#D99B6C", chest=(.18, .13), belly=(.17, .135), arm=.05, fore=.044, leg=.088, calf=.066)

# joints in the rest pose (arms out to the sides)
HIP, KNEE, ANKLE = .79, .43, .085
HIPX, SHOX, SHOZ = .1, .205, 1.215
UPPER, FORE = .265, .25
THIGH, SHIN = HIP - KNEE, KNEE - ANKLE
NECK, HEADZ = 1.315, 1.37


def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


def frame(x, y):
    """Rotation whose Y axis runs along the bone and whose X axis is the hinge."""
    y = Vector(y).normalized()
    x = Vector(x)
    x = (x - y * x.dot(y)).normalized()
    return Matrix((x, y, x.cross(y))).transposed()


BONES = {  # name: (parent, head, tail, hinge axis)
    "root": (None, (0, 0, 0), (0, .2, 0), (1, 0, 0)),
    "pelvis": ("root", (0, 0, HIP), (0, 0, .92), (1, 0, 0)),
    "spine": ("pelvis", (0, 0, .92), (0, 0, 1.08), (1, 0, 0)),
    "chest": ("spine", (0, 0, 1.08), (0, 0, NECK), (1, 0, 0)),
    "head": ("chest", (0, 0, HEADZ), (0, 0, 1.7), (1, 0, 0)),
}
for s, k in (("L", 1), ("R", -1)):
    ax = (0, 0, -k)
    BONES |= {
        f"upperarm.{s}": ("chest", (k * SHOX, 0, SHOZ), (k * (SHOX + UPPER), 0, SHOZ), ax),
        f"forearm.{s}": (f"upperarm.{s}", (k * (SHOX + UPPER), 0, SHOZ), (k * (SHOX + UPPER + FORE), 0, SHOZ), ax),
        f"hand.{s}": (f"forearm.{s}", (k * (SHOX + UPPER + FORE), 0, SHOZ), (k * (SHOX + UPPER + FORE + .12), 0, SHOZ), ax),
        f"thigh.{s}": ("pelvis", (k * HIPX, 0, HIP), (k * HIPX, 0, KNEE), (1, 0, 0)),
        f"shin.{s}": (f"thigh.{s}", (k * HIPX, 0, KNEE), (k * HIPX, 0, ANKLE), (1, 0, 0)),
        f"foot.{s}": (f"shin.{s}", (k * HIPX, 0, ANKLE), (k * HIPX, -.16, ANKLE), (1, 0, 0)),
    }
REST = {n: Matrix.Translation(h) @ frame(ax, Vector(t) - Vector(h)).to_4x4() for n, (p, h, t, ax) in BONES.items()}


class Shape:
    """Collects points, faces, colours, bone weights and face controls into one mesh."""

    def __init__(self):
        self.v, self.f, self.m, self.w, self.mats, self.keys = [], [], [], [], [], {}

    def add(self, pts, faces, colour, weight, keys=None):
        n = len(self.v)
        pts = [Vector(p) for p in pts]
        if colour not in self.mats:
            self.mats.append(colour)
        self.v += pts
        self.f += [[n + i for i in q] for q in faces]
        self.m += [self.mats.index(colour)] * len(faces)
        self.w += [weight(p) if callable(weight) else {weight: 1} for p in pts]
        for k, fn in (keys or {}).items():
            self.keys.setdefault(k, {}).update({n + i: Vector(fn(p)) for i, p in enumerate(pts)})

    def loft(self, rings, colour, weight, keys=None, split=None):
        """rings: list of closed loops of points. Caps both ends. split(ring index) can change the colour."""
        k = len(rings[0])
        pts = [p for r in rings for p in r]
        a, b = len(pts), len(pts) + 1
        pts += [sum((Vector(p) for p in rings[0]), Vector()) / k, sum((Vector(p) for p in rings[-1]), Vector()) / k]
        groups = {}
        for i in range(len(rings) - 1):
            for j in range(k):
                c = split(i, j / k) if split else colour
                groups.setdefault(c, []).append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))
        first, last = (split(0, 0), split(len(rings) - 2, 0)) if split else (colour, colour)
        e = (len(rings) - 1) * k
        groups.setdefault(first, []).extend((a, (j + 1) % k, j) for j in range(k))
        groups.setdefault(last, []).extend((b, e + j, e + (j + 1) % k) for j in range(k))
        n = len(self.v)
        self.add(pts, [], next(iter(groups)), weight, keys)
        for c, fs in groups.items():
            if c not in self.mats:
                self.mats.append(c)
            self.f += [[n + i for i in q] for q in fs]
            self.m += [self.mats.index(c)] * len(fs)

    def tube(self, path, radii, colour, weight, k=20, keys=None, split=None, up=(0, 0, 1), flat=1.0):
        """A rounded tube along a path. radii: one per path point."""
        path = [Vector(p) for p in path]
        rings = []
        prev = None
        for i, (p, r) in enumerate(zip(path, radii)):
            d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            u = prev if prev else Vector(up)
            if abs(u.dot(d)) > .98:
                u = Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))
            x = (u - d * u.dot(d)).normalized()
            prev = x
            y = d.cross(x)
            rings.append([p + (x * math.cos(a) + y * math.sin(a) * flat) * r for a in np.linspace(0, 2 * math.pi, k, endpoint=False)])
        self.loft(rings, colour, weight, keys, split)

    def ball(self, c, r, colour, weight, n=20, power=1.0, keys=None, warp=None, tilt=None):
        """An ellipsoid. power below 1 makes it boxier."""
        c, r = Vector(c), Vector(r) if hasattr(r, "__len__") else Vector((r, r, r))
        rot = Matrix.Rotation(tilt[0], 3, tilt[1]) if tilt else Matrix.Identity(3)
        s = lambda x: math.copysign(abs(x) ** power, x)
        rings = []
        for i in range(1, n // 2 + 3):
            t = math.pi * i / (n // 2 + 3)
            ring = []
            for a in np.linspace(0, 2 * math.pi, n, endpoint=False):
                p = Vector((s(math.sin(t)) * s(math.cos(a)) * r.x, s(math.sin(t)) * s(math.sin(a)) * r.y, -math.cos(t) * r.z))
                if warp:
                    p = Vector(warp(p))
                ring.append(c + rot @ p)
            rings.append(ring)
        self.loft(rings, colour, weight, keys)

    def build(self, name, arm):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(p) for p in self.v], [], self.f)
        for c in self.mats:
            me.materials.append(toon(c))
        me.polygons.foreach_set("material_index", self.m)
        me.polygons.foreach_set("use_smooth", [True] * len(self.f))
        me.validate()
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        for b in BONES:
            ob.vertex_groups.new(name=b)
        for i, w in enumerate(self.w):
            for b, x in w.items():
                if x > .001:
                    ob.vertex_groups[b].add([i], x, "REPLACE")
        if self.keys:
            ob.shape_key_add(name="Basis")
            for k, moves in self.keys.items():
                sk = ob.shape_key_add(name=k, from_mix=False)
                sk.value = 0
                for i, p in moves.items():
                    sk.data[i].co = p
        ob.parent = arm
        ob.modifiers.new("bones", "ARMATURE").object = arm
        return ob


def toon(colour):
    """Flat cel shading with one shadow step, so renders match the app."""
    if colour in bpy.data.materials:
        return bpy.data.materials[colour]
    m = bpy.data.materials.new(colour)
    if not m.node_tree:
        m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    base = rgb(colour)
    m.diffuse_color = (*base, 1)
    out = t.nodes.new("ShaderNodeOutputMaterial")
    dif = t.nodes.new("ShaderNodeBsdfDiffuse")
    s2r = t.nodes.new("ShaderNodeShaderToRGB")
    ramp = t.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    e = ramp.color_ramp.elements
    shade = [base[0] * .52, base[1] * .42, base[2] * .56]
    if colour == "#FFFFFF":
        shade = [.62, .6, .74]
    e[0].position, e[0].color = 0, (*shade, 1)
    e[1].position, e[1].color = .16, (*base, 1)
    if colour != INK and max(base) > .02:
        hi = e.new(.93)
        hi.color = (*[min(1, c * 1.1 + .05) for c in base], 1)
    em = t.nodes.new("ShaderNodeEmission")
    dif.inputs[0].default_value = (1, 1, 1, 1)
    t.links.new(dif.outputs[0], s2r.inputs[0])
    t.links.new(s2r.outputs[0], ramp.inputs[0])
    t.links.new(ramp.outputs[0], em.inputs[0])
    t.links.new(em.outputs[0], out.inputs[0])
    return m


def smooth(x, a, b):
    x = min(1, max(0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


def torso_weight(p):
    a, b = smooth(p.z, .86, .98), smooth(p.z, 1.0, 1.14)
    return {"pelvis": 1 - a, "spine": a * (1 - b), "chest": a * b}


def limb_weight(upper, lower, joint, axis, soft=.05, end=None, end_at=0):
    def fn(p):
        d = abs(p[axis]) if axis == 0 else -p[axis]
        t = smooth(d, joint - soft, joint + soft)
        w = {upper: 1 - t, lower: t}
        if end:
            u = smooth(d, end_at - .02, end_at + .02)
            w = {upper: w[upper] * (1 - u), lower: w[lower] * (1 - u), end: u}
        return w
    return fn


def rounded(r, n=5):
    return [(-r * math.cos(a) , r * math.sin(a)) for a in np.linspace(0.25, math.pi / 2, n)]


def make(name):
    """Returns (armature, [meshes])."""
    c = CAST[name]
    ad = bpy.data.armatures.new(name)
    arm = bpy.data.objects.new(name, ad)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for n, (p, h, t, ax) in BONES.items():
        b = ad.edit_bones.new(n)
        b.head, b.tail = h, t
        b.matrix = REST[n]
        b.length = (Vector(t) - Vector(h)).length
        if p:
            b.parent = ad.edit_bones[p]
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"

    body, face = Shape(), Shape()
    SK, TOP, PANTS = c["skin"], c["top"], c["pants"]
    (cx, cy), (bx, by) = c["chest"], c["belly"]

    # torso: a stack of rounded slices from hips to neck
    prof = [(.70, .10, .10), (.725, .165, .14), (.77, bx * .93, by * .93), (.83, bx * .99, by), (.90, bx, by * 1.02), (.98, bx * .99, by),
            (1.06, (bx + cx) / 2 * 1.0, (by + cy) / 2), (1.13, cx, cy), (1.20, cx * .97, cy * .93), (1.255, cx * .8, cy * .75),
            (1.295, cx * .5, cy * .56), (1.33, .075, .078), (1.40, .07, .072)]
    if c.get("plain"):  # no seat sticking out behind when the hips fold
        prof[:4] = [(.765, .05, .04), (.785, .10, .075), (.81, bx * .86, by * .72), (.845, bx * .97, by * .9)]
    rings, zs = [], []
    for i in range(len(prof) - 1):
        for u in np.linspace(0, 1, 5)[:-1]:
            z0, z1 = prof[i], prof[i + 1]
            # Catmull-Rom keeps the sides smooth
            q = [prof[max(i - 1, 0)], z0, z1, prof[min(i + 2, len(prof) - 1)]]
            v = [.5 * ((2 * q[1][n]) + (-q[0][n] + q[2][n]) * u + (2 * q[0][n] - 5 * q[1][n] + 4 * q[2][n] - q[3][n]) * u * u + (-q[0][n] + 3 * q[1][n] - 3 * q[2][n] + q[3][n]) * u ** 3) for n in range(3)]
            zs.append(v[0])
            fwd = -.018 * math.exp(-((v[0] - .93) / .1) ** 2) * (by / .19) ** 3
            rings.append([(v[1] * math.copysign(abs(math.cos(a)) ** .88, math.cos(a)), v[2] * math.copysign(abs(math.sin(a)) ** .94, math.sin(a)) + fwd, v[0]) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)])

    body.loft(rings, SK, torso_weight, split=lambda i, a: PANTS if zs[i] < .87 else SK)

    def neckline(a):
        """Top edge of the shirt, by direction around the body."""
        side = abs(math.cos(a))
        if c["sleeve"]:
            return 1.262 + .03 * side
        scoop = 1.19 if math.sin(a) < 0 else 1.225
        strap = smooth(side, .40, .56) * (1 - smooth(side, .84, .93))
        arm = smooth(side, .84, .95)
        return scoop + (1.30 - scoop) * strap - (scoop - 1.115) * arm
    shirt = []
    for r0, z in zip(rings, zs):
        if z > .80:
            shirt.append([(x * 1.03, y * 1.03 - (.004 if y < 0 else -.004), min(z, neckline(2 * math.pi * j / 40))) for j, (x, y, _) in enumerate(r0)])
    body.loft(shirt, TOP, torso_weight)
    body.tube([(bx * 1.0 * math.cos(a), by * 1.0 * math.sin(a), .815) for a in np.linspace(0, 2 * math.pi, 41)], [.013] * 41, c["stripe"], torso_weight, k=8)

    if c.get("tunic"):  # a kurta hem that follows the thighs a little
        def hem(p):
            t = .55 * smooth(-p.z, -.80, -.62)
            l = smooth(p.x, -.08, .08)
            return {"pelvis": 1 - t, "thigh.L": t * l, "thigh.R": t * (1 - l)}
        sk = [(.9, 1.0), (.84, 1.03), (.78, 1.07), (.72, 1.12), (.665, 1.17), (.65, 1.175)]
        body.loft([[(bx * f * math.cos(a), by * f * 1.02 * math.sin(a), z) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)] for z, f in sk], TOP, hem,
                  split=lambda i, a: c["stripe"] if i == 4 else TOP)

    for s, k in (("L", 1), ("R", -1)):
        # arms
        a0, a1 = c["arm"], c["fore"]
        elbow, wrist = SHOX + UPPER, SHOX + UPPER + FORE
        xs = [SHOX - .04, SHOX - .01, SHOX + .03, SHOX + .08, SHOX + .14, SHOX + .2, elbow - .03, elbow, elbow + .03, elbow + .08, elbow + .14, wrist - .04, wrist, wrist + .02]
        rs = [a0 * .7, a0 * .98, a0 * 1.12, a0 * 1.1, a0 * 1.06, a0 * .95, a0 * .84, a0 * .82, a1 * 1.05, a1 * 1.12, a1, a1 * .8, a1 * .74, a1 * .7]
        w = limb_weight(f"upperarm.{s}", f"forearm.{s}", elbow, 0, .06, f"hand.{s}", wrist)
        body.tube([(k * x, 0, SHOZ) for x in xs], rs, SK, w, k=22)
        if c["sleeve"]:
            sl = [(SHOX - .05, a0 * .9), (SHOX - .01, a0 * 1.2), (SHOX + .03, a0 * 1.32), (SHOX + .09, a0 * 1.32), (SHOX + .135, a0 * 1.36), (SHOX + .15, a0 * 1.34)]
            body.tube([(k * x, 0, SHOZ) for x, _ in sl], [r for _, r in sl], TOP, f"upperarm.{s}", k=22, split=lambda i, a: c["stripe"] if i == 4 else TOP)
        if not c.get("plain"):
            body.tube([(k * x, 0, SHOZ) for x in (wrist - .062, wrist - .055, wrist - .02, wrist - .013)], [a1 * .8, a1 * 1.0, a1 * .97, a1 * .75], c["band"], f"forearm.{s}", k=18)
        # hand: palm, three fingers and a thumb. The palm faces down in this pose.
        H = f"hand.{s}"
        body.ball((k * (wrist + .055), 0, SHOZ), (.058, .05, .032), SK, H, n=18, power=.85)
        for y, l in ((-.031, .052), (0, .062), (.031, .052)):
            x0 = wrist + .09
            body.tube([(k * (x0 + l * u), y * (1 + .15 * u), SHOZ - .014 * u * u) for u in (0, .3, .6, .85, 1)], [.019, .0195, .019, .016, .008], SK, H, k=12)
        body.tube([(k * (wrist + .03 + .055 * u), -.035 - .035 * u, SHOZ - .004) for u in (0, .35, .7, .92, 1)], [.018, .02, .019, .014, .006], SK, H, k=12)

        # legs
        l0, l1 = c["leg"], c["calf"]
        T, S = f"thigh.{s}", f"shin.{s}"
        X = k * HIPX
        zs_ = [HIP + .03, HIP - .02, HIP - .08, HIP - .16, HIP - .25, KNEE + .05, KNEE, KNEE - .05, KNEE - .11, KNEE - .19, ANKLE + .09, ANKLE + .045, ANKLE + .02]
        lr = [l0 * .7, l0 * 1.02, l0 * 1.08, l0 * 1.02, l0 * .92, l0 * .83, l0 * .8, l1 * 1.1, l1 * 1.14, l1 * 1.04, l1 * .86, l1 * .84, l1 * .78]
        shorts = c.get("shorts")

        def leg_colour(i, a, shorts=shorts, k=k):
            if shorts:
                return SK
            out = (a < .06 or a > .94) if k > 0 else .44 < a < .56
            return PANTS
        w = limb_weight(T, S, -KNEE, 2, .07)
        body.tube([(X, 0, z) for z in zs_], lr, PANTS, w, k=24, split=leg_colour, up=(1, 0, 0))
        if not shorts:  # a side stripe sitting just proud of the leg
            pts = [(X + k * r * .97, 0, z) for z, r in zip(zs_[2:-1], lr[2:-1])]
            body.tube(pts, [.017] * len(pts), c["stripe"], w, k=10, up=(0, 1, 0), flat=.45)
            body.tube([(X, 0, z) for z in (ANKLE + .075, ANKLE + .068, ANKLE + .035, ANKLE + .028)], [l1 * .8, l1 * .98, l1 * .98, l1 * .8], c["stripe"], S, k=20, up=(1, 0, 0))
        else:
            q = [(HIP + .02, .9), (HIP - .05, 1.16), (HIP - .15, 1.2), (HIP - .235, 1.24), (HIP - .255, 1.22)]
            body.tube([(X, 0, z) for z, _ in q], [l0 * f for _, f in q], PANTS, T, k=24, up=(1, 0, 0), split=lambda i, a: c["stripe"] if i == 3 else PANTS)
            body.tube([(X, 0, z) for z in (ANKLE + .13, ANKLE + .12, ANKLE + .05, ANKLE + .02)], [l1 * .85, l1 * 1.0, l1 * .98, l1 * .8], c["stripe"], S, k=20, up=(1, 0, 0))
        # shoes
        F = f"foot.{s}"

        def shoe(p):  # flat underneath, taller at the heel
            z = max(p.z, -.05)
            if p.y < 0 and z > 0:
                z *= 1 - .35 * smooth(-p.y, .0, .13)
            return (p.x * (1 + .12 * smooth(-p.y, 0, .1)), p.y, z)
        body.ball((X, -.045, .07), (.066, .148, .072), c["shoe"], F, n=26, power=.86, warp=shoe)
        body.ball((X, -.045, .026), (.074, .158, .026), c["sole"], F, n=26, power=.75, warp=lambda p: (p.x * (1 + .12 * smooth(-p.y, 0, .1)), p.y, p.z))
        for y in (-.075, -.1, -.125):
            body.tube([(X + dx, y, .118 - (abs(dx) * .35) + (y + .075) * .42) for dx in (-.032, -.015, 0, .015, .032)], [.0055] * 5, c["sole"], F, k=6)

    # ---- head ----
    hx, hy, hz = c["head"]
    C = Vector((0, -.012, 1.452 if c.get("plain") else 1.545))
    H = "head"

    def skull(p):  # fuller cheeks, softer chin
        t = p.z / hz
        return (p.x * (1 + .07 * math.exp(-((t + .35) / .4) ** 2)), p.y * (1 + .03 * math.exp(-((t + .3) / .4) ** 2)), p.z)
    face.ball(C, (hx, hy, hz), SK, H, n=40, power=.92, warp=skull)

    def front(x, z):
        """A point on the face at this x and height."""
        t = min(.98, (abs(x) / hx) ** 2.1 + (abs(z) / hz) ** 2.1)
        return Vector((x, C.y - hy * (1 - t) ** .5, C.z + z))
    if c.get("plain"):  # just a nose, to show which way it looks
        face.ball(front(0, -.01), (.014, .02, .02), SK, H, n=12)
        return arm, [body.build(name + "-body", arm), face.build(name + "-face", arm)]
    for k in (1, -1):
        face.ball((k * hx * 1.0, .005, C.z - .02), (.03, .038, .052), SK, H, n=16)
    ez, ex = .03, .068
    lid = lambda c0: lambda p: (p.x, p.y + .004, c0.z - .006 + (p.z - c0.z) * .07)
    for k in (1, -1):
        e = front(k * ex, ez)
        face.ball(e + Vector((0, .012, 0)), (.043, .026, .055), "#FFFFFF", H, n=22, keys={"blink": lid(e), "wide": lambda p, e=e: (p.x, p.y, e.z + (p.z - e.z) * 1.18)})
        q = e + Vector((-k * .006, -.012, -.004))
        look = {f"look{d}": (lambda p, v=v: p + Vector(v)) for d, v in (("X", (.016, 0, 0)), ("Z", (0, .002, .02)))}
        face.ball(q, (.0215, .008, .029), INK, H, n=16, keys={"blink": lid(e), **look})
        g = q + Vector((-.007, -.0075, .011))
        face.ball(g, (.0065, .003, .0085), "#FFFFFF", H, n=10, keys={"blink": lid(e), **look})
        # brows
        bz = ez + (.082 if not c.get("glasses") else .088)
        pts = [front(k * (ex - .045 + .09 * u), bz + .012 * math.sin(math.pi * u)) + Vector((0, -.004, 0)) for u in np.linspace(0, 1, 7)]
        big = 1.25 if c.get("moustache") else .72
        face.tube(pts, [x * big for x in (.008, .0125, .0145, .014, .0125, .0095, .005)], c["hair"], H, k=10, keys={
            "browUp": lambda p: (p.x, p.y + .002, p.z + .026),
            "angry": lambda p, k=k: (p.x - k * .006, p.y - .002, p.z - .03 + .042 * min(1, max(0, (k * p.x - ex + .045) / .09)))})
    face.ball(front(0, -.026) + Vector((0, -.006, 0)), (.036, .034, .031) if c.get("moustache") else (.026, .025, .022), SK, H, n=18)

    # mouth: one dark shape with teeth and tongue, thin at rest, opened by the face controls
    mz = -.106 if c.get("moustache") else -.086
    m0 = front(0, mz)

    def mouth(sx, sz, dz=0, curve=0):
        def fn(p):
            x, z = (p.x - m0.x) * sx, (p.z - m0.z) * sz
            y = front(x, max(-.17, mz + z + dz)).y
            return (x, y + (p.y - front(p.x, p.z - C.z).y), m0.z + z + dz + curve * (x / .05) ** 2)
        return fn
    opens = {"open": mouth(.95, 6.5, -.018), "oh": mouth(.55, 6.2, -.016), "ee": mouth(1.28, 3.0, -.006, .006), "smile": mouth(1.35, 2.2, -.004, .02), "sad": mouth(1.0, 1.0, .004, -.018)}
    n = 26
    pts, fs = [], []
    for r in (1.0, .72, .4):
        for a in np.linspace(0, 2 * math.pi, n, endpoint=False):
            x, z = .047 * r * math.cos(a), mz + .0065 * r * math.sin(a)
            p = front(x, z)
            pts.append((p.x, p.y - .0045 - .002 * (1 - r), p.z))
    pts.append(tuple(front(0, mz) + Vector((0, -.0072, 0))))
    for ring in range(2):
        fs += [(ring * n + j, ring * n + (j + 1) % n, (ring + 1) * n + (j + 1) % n, (ring + 1) * n + j) for j in range(n)]
    fs += [(2 * n + j, 2 * n + (j + 1) % n, 3 * n) for j in range(n)]
    face.add(pts, fs, "#4A1020", H, opens)

    def patch(colour, wide, tall, at, lift):  # teeth and tongue ride inside the mouth
        pts, fs = [], []
        for a in np.linspace(0, 2 * math.pi, 18, endpoint=False):
            x, z = wide * math.cos(a), mz + at + tall * (abs(math.sin(a)) ** .7) * math.copysign(1, math.sin(a))
            p = front(x, z)
            pts.append((p.x, p.y - lift, p.z))
        pts.append(tuple(front(0, mz + at) + Vector((0, -lift - .0006, 0))))
        fs = [(j, (j + 1) % 18, 18) for j in range(18)]
        face.add(pts, fs, colour, H, opens)
    patch("#FFFFFF", .034, .0017, .0034, .0078)
    patch("#F0607A", .026, .0018, -.0037, .0078)

    if c.get("moustache"):
        for k in (1, -1):
            pts, rs = [], []
            for u in np.linspace(0, 1, 17):  # a thin dip, then a proud upward curl
                x = .003 + .125 * u - .034 * max(0, (u - .74) / .26) ** 2
                z = -.054 - .017 * math.sin(math.pi * min(1, u * 1.45)) + .062 * max(0, (u - .5) / .5) ** 1.7
                p = front(k * x, z)
                pts.append(p + Vector((0, -.012 - .01 * math.sin(math.pi * u), 0)))
                rs.append(.0215 * (1 - u) ** .55 * (.62 + .6 * math.sin(math.pi * min(1, u * 1.75))) + .0032)
            up = lambda p: (p.x * 1.03, p.y, p.z + .012 + .05 * max(0, abs(p.x) - .05))
            face.tube(pts, rs, c["hair"], H, k=14, keys={"smile": up, "open": lambda p: (p.x, p.y - .003, p.z + .008), "oh": lambda p: (p.x * .96, p.y - .003, p.z + .007)})

    # hair
    HR = c["hair"]
    if c["hairstyle"] == "crop":
        def cap(p):
            back = smooth(p.y, -.09, .02)
            low = -.055 * back + .085 * (1 - back)
            return (p.x, p.y, max(p.z, low))
        face.ball(C + Vector((0, .008, .012)), (hx * 1.035, hy * 1.04, hz * 1.03), HR, H, n=36, power=.92, warp=cap)
        for i, x in enumerate(np.linspace(-.105, .105, 6)):  # a swept-back quiff
            face.ball((x, -.07 - .035 * math.cos(x * 12), C.z + hz * .93 + .012 * math.cos(x * 14)), (.042, .062, .038), HR, H, n=14, tilt=(-.5, "X"))
    elif c["hairstyle"] == "parted":
        def cap(p):
            back = smooth(p.y, -.11, .0)
            low = -.09 * back + (.095 + .035 * math.exp(-(p.x / .05) ** 2)) * (1 - back)
            return (p.x, p.y, max(p.z, low))
        face.ball(C + Vector((0, .008, .008)), (hx * 1.05, hy * 1.06, hz * 1.05), HR, H, n=38, power=.92, warp=cap)
        face.ball((0, .15, C.z + .15), (.088, .08, .083), HR, H, n=22)
        face.tube([(.078 * math.cos(a), .125 + .035 * math.sin(a) * .4, C.z + .118 + .035 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)], [.013] * 25, c["band"], H, k=8)
    else:
        def cap(p):
            back = smooth(p.y, -.09, .02)
            return (p.x, p.y, max(p.z, -.05 * back + .075 * (1 - back)))
        face.ball(C + Vector((0, .008, .01)), (hx * 1.05, hy * 1.05, hz * 1.04), HR, H, n=34, power=.92, warp=cap)
        rng = np.random.default_rng(4)
        for i in range(15):
            a = i * 2.4
            r = .125 * math.sqrt((i + .5) / 15)
            face.ball((r * math.cos(a), r * math.sin(a) - .02, C.z + hz * (1.0 - .35 * (r / .125) ** 2)), .05 + .012 * rng.random(), HR, H, n=14)

    if c.get("headband"):
        z = .098 if c.get("moustache") else .105
        for dz, col, r in ((0, c["band"], .024),):
            f = (1 - (z / hz) ** 2.1) ** .5 * 1.05
            pts = [(hx * f * 1.0 * math.copysign(abs(math.cos(a)) ** .92, math.cos(a)), C.y + .004 + hy * f * math.copysign(abs(math.sin(a)) ** .92, math.sin(a)), C.z + z) for a in np.linspace(0, 2 * math.pi, 49)]
            face.tube(pts, [r] * 49, col, H, k=12, flat=.5, up=(0, 0, 1))
        for t in (.35, -.25):  # the knot's tails
            face.tube([(.03 * t * 4 * u, C.y + hy * 1.0 + .05 * u + .012, C.z + z - .1 * u) for u in (0, .3, .6, 1)], [.014, .022, .026, .02], c["band"], H, k=10, flat=.35, up=(1, 0, 0))
    if c.get("bindi"):
        face.ball(front(0, .092) + Vector((0, -.003, 0)), (.0125, .005, .0125), "#F2382C", H, n=12)
    if c.get("glasses"):
        for k in (1, -1):
            pts = [front(k * ex, ez) + Vector((.057 * math.cos(a), -.024, .055 * math.sin(a))) for a in np.linspace(0, 2 * math.pi, 29)]
            face.tube(pts, [.0062] * 29, "#F2382C", H, k=8)
            face.tube([front(k * ex, ez) + Vector((k * .057, -.024, .012)), (k * hx * .98, -.09, C.z + .05), (k * hx * 1.05, .01, C.z + .03)], [.006] * 3, "#F2382C", H, k=8)
            face.ball((k * hx * 1.03, -.02, C.z - .085), (.012, .012, .017), "#FFB21A", H, n=12)
        face.tube([front(-.013, ez) + Vector((0, -.024, .012)), front(0, ez) + Vector((0, -.022, .019)), front(.013, ez) + Vector((0, -.024, .012))], [.006] * 3, "#F2382C", H, k=8)
    if c.get("whistle"):
        w = "chest"
        for k in (1, -1):
            body.tube([(k * .085, .02, 1.32), (k * .1, -.07, 1.3), (k * .085, -cy * .93, 1.21), (k * .045, -cy * 1.05, 1.13), (k * .006, -cy * 1.09, 1.075)], [.0075] * 5, "#F2382C", w, k=8)
        body.ball((0, -cy * 1.1 - .005, 1.05), (.022, .022, .022), "#FFF3DA", w, n=16)
        body.tube([(0, -cy * 1.1 - .005, 1.066), (.045, -cy * 1.1 - .008, 1.066)], [.0105, .0095], "#FFF3DA", w, k=8)
    if c.get("scarf"):  # a dupatta tied across the chest, out of the way
        pts = []
        for u in np.linspace(0, 1, 13):
            z = 1.27 - .37 * u
            x = -.15 + .33 * u
            r = min(.97, abs(x) / (cx + .03))
            pts.append((x, -(cy + .022) * (1 - r * r) ** .5 - .012 - .02 * math.sin(math.pi * u), z))
        if not c.get("plain"):
            body.tube(pts, [.03] * 13, c["band"], torso_weight, k=12, flat=.35, up=(0, 0, 1))
    return arm, [body.build(name + "-body", arm), face.build(name + "-face", arm)]


def outline(ob, width=.0065):
    """Ink line: a slightly larger copy that only shows from behind."""
    m = bpy.data.materials.get("ink-line") or bpy.data.materials.new("ink-line")
    if not m.node_tree:
        m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    o, e = t.nodes.new("ShaderNodeOutputMaterial"), t.nodes.new("ShaderNodeEmission")
    e.inputs[0].default_value = (*rgb(INK), 1)
    t.links.new(e.outputs[0], o.inputs[0])
    m.use_backface_culling = True
    n = len(ob.data.materials)
    ob.data.materials.append(m)
    s = ob.modifiers.new("ink", "SOLIDIFY")
    s.thickness, s.offset, s.use_flip_normals, s.use_rim, s.material_offset = -width, -1, True, False, n
    return s


# ---- posing ----

def two_bone(a, target, l1, l2, pole):
    """Where the elbow or knee goes so the hand or foot lands on its target."""
    a, target, pole = Vector(a), Vector(target), Vector(pole)
    d = target - a
    L = min(d.length, (l1 + l2) * .9995)
    L = max(L, abs(l1 - l2) + .001)
    u = d.normalized()
    pole = (pole - u * pole.dot(u)).normalized()
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L)
    return a + u * x + pole * math.sqrt(max(0, l1 * l1 - x * x)), a + u * L


def rot(x=0, y=0, z=0):
    return Matrix.Rotation(z, 3, "Z") @ Matrix.Rotation(y, 3, "Y") @ Matrix.Rotation(x, 3, "X")


def solve(p):
    """Turns a pose description into bone matrices.

    p: hips (x,y,z), lean/turn/tilt for pelvis, spine and chest and head as (pitch, roll, yaw) in radians,
       hand.L/R and foot.L/R targets, elbow.L/R and knee.L/R directions, optional palm.L/R and toes.L/R directions.
    """
    M = {"root": REST["root"].copy()}
    U = frame((1, 0, 0), (0, 0, 1))  # rest rotation of the spine bones

    def spine(name, parent, r):
        M[name] = Matrix.Translation(parent) @ (r @ U).to_4x4()
    P = Vector(p["hips"])
    r0 = rot(*p.get("pelvis", (0, 0, 0)))
    spine("pelvis", P, r0)
    s1 = P + r0 @ Vector((0, 0, .92 - HIP))
    r1 = r0 @ rot(*p.get("spine", (0, 0, 0)))
    spine("spine", s1, r1)
    s2 = s1 + r1 @ Vector((0, 0, .16))
    r2 = r1 @ rot(*p.get("chest", (0, 0, 0)))
    spine("chest", s2, r2)
    s3 = s2 + r2 @ Vector((0, 0, HEADZ - 1.08))
    r3 = rot(*p["face"]) if "face" in p else r2 @ rot(*p.get("head", (0, 0, 0)))
    spine("head", s3, r3)
    for s, k in (("L", 1), ("R", -1)):
        sh = s2 + r2 @ Vector((k * SHOX, 0, SHOZ - 1.08 + p.get("shrug", 0)))
        pole = Vector(p.get("elbow." + s, (k * .3, 1, -.2)))
        el, wr = two_bone(sh, p["hand." + s], UPPER, FORE, pole)
        chain = (wr - sh).normalized()
        x = pole.cross(chain)
        M["upperarm." + s] = Matrix.Translation(sh) @ frame(x, el - sh).to_4x4()
        M["forearm." + s] = Matrix.Translation(el) @ frame(x, wr - el).to_4x4()
        if "fingers." + s in p:  # palm normal n: the hinge (rest: palm faces -Z, hinge is -k*Z)
            M["hand." + s] = Matrix.Translation(wr) @ frame(Vector(p["palm." + s]) * k, p["fingers." + s]).to_4x4()
        else:
            M["hand." + s] = Matrix.Translation(wr) @ frame(x, wr - el).to_4x4()
        h = P + r0 @ Vector((k * HIPX, 0, 0))
        pole = Vector(p.get("knee." + s, (k * .12, -1, 0)))
        kn, an = two_bone(h, p["foot." + s], THIGH, SHIN, pole)
        x = pole.cross((an - h).normalized())
        M["thigh." + s] = Matrix.Translation(h) @ frame(x, kn - h).to_4x4()
        M["shin." + s] = Matrix.Translation(kn) @ frame(x, an - kn).to_4x4()
        t = Vector(p.get("toes." + s, (k * .12, -1, 0)))
        M["foot." + s] = Matrix.Translation(an) @ frame(Vector(p.get("ankle." + s, (1, k * .12, 0))), t).to_4x4()
    return M


def key(arm, M, f, bones=None):
    """Writes the pose as keyframes, working out each bone relative to its parent."""
    for n, (p, *_) in BONES.items():
        pb = arm.pose.bones[n]
        rest = REST[p].inverted() @ REST[n] if p else REST[n]
        now = M[p].inverted() @ M[n] if p else M[n]
        b = rest.inverted() @ now
        q = b.to_quaternion()
        if f and pb.rotation_quaternion.dot(q) < 0:
            q.negate()
        pb.rotation_quaternion = q
        pb.keyframe_insert("rotation_quaternion", frame=f)
        if n in ("root", "pelvis"):
            pb.location = b.to_translation()
            pb.keyframe_insert("location", frame=f)
