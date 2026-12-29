"""Turns the movements into the two kinds of guide a video model understands: depth pictures and stick figures.
blender -b -P controls.py -- <folder> <man|woman> <depth|joints> [move ...]"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector
import cast, more

out, who, kind, *only = sys.argv[sys.argv.index("--") + 1:]
ALL = {**more.STAGED, **more.LOOPED}
FAR = ("fold", "child", "dog")  # big movements get twice the pictures, or faces smear; shoot.py keeps every second one
SWAY = ("lunge", "sidelunge", "sidebend", "crosscrunch")  # these go back the way they came: film only from the far left to the far right, at half speed. shoot.py unfolds it into a full round
when = lambda name, i, n: .23 + .5 * i / 32 if name in SWAY else i / (n - 1)
names = [n for n in ALL if not only or n in only]


def joints(pose, yaw):
    M, R = cast.solve(pose), Matrix.Rotation(math.radians(yaw), 4, "Z")
    at = lambda b, v=(0, 0, 0): list((R @ (M[b] @ Vector(v))))
    p = {"nose": at("head", (0, .13, .15)), "eyeL": at("head", (.035, .16, .11)), "eyeR": at("head", (-.035, .16, .11)), "earL": at("head", (.09, .12, 0)), "earR": at("head", (-.09, .12, 0))}
    for s in "LR":
        p |= {"sho" + s: at("upperarm." + s), "elb" + s: at("forearm." + s), "wri" + s: at("hand." + s), "hip" + s: at("thigh." + s), "kne" + s: at("shin." + s), "ank" + s: at("foot." + s), "toe" + s: at("foot." + s, (0, .15, 0))}
    p["neck"] = [(a + b) / 2 for a, b in zip(p["shoL"], p["shoR"])]
    return p


if kind == "joints":
    J = {}
    for name in names:
        fn, yaw, w, h, size, cx, cz = ALL[name]
        n = 33 if name in more.LOOPED or name in FAR else 17
        k = max(w, h) / size
        J[name] = {"w": w, "h": h, "frames": [{j: [round(w / 2 + (v[0] - cx) * k, 1), round(h / 2 - (v[2] - cz) * k, 1), round(v[1], 3)] for j, v in joints(fn(when(name, i, n)), yaw).items()} for i in range(n)]}
    json.dump(J, open(out, "w"), separators=(",", ":"))
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True; sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
    arm, obs = cast.make(who)
    m = bpy.data.materials.new("depth"); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    d, r, e, o = (t.nodes.new("ShaderNode" + x) for x in ("CameraData", "MapRange", "Emission", "OutputMaterial"))
    r.inputs["From Min"].default_value, r.inputs["From Max"].default_value, r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = 9.0, 11.0, 1.0, .18
    t.links.new(d.outputs["View Z Depth"], r.inputs["Value"]); t.links.new(r.outputs["Result"], e.inputs["Color"]); t.links.new(e.outputs[0], o.inputs[0])
    for ob in obs:
        if ob.type == "MESH":
            ob.data.materials.clear(); ob.data.materials.append(m)

    def ball(r):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=1); ob = bpy.context.object; ob.data.materials.append(m)
        for f in ob.data.polygons: f.use_smooth = True
        ob.rotation_mode = "QUATERNION"; ob["r"] = r
        return ob

    # hair and a nose, so the model knows which way the head looks and leaves room for a ponytail
    HEAD = [] if who == "mini" else [(ball((.016, .02, .022)), (0, .115, .112)), (ball((.094, .112, .108)), (0, .175, -.022))]
    HEAD += [(ball((.074, .03, .085)), (0, .264, .02))] if who == "man" else []
    if who == "mini":  # a big round child's head, two bunches of hair, a small nose
        HEAD = [(ball((.02, .022, .03)), (0, .1, .165)), (ball((.165, .165, .16)), (0, .155, 0)), (ball((.178, .165, .165)), (0, .19, -.022))]
        HEAD += [(ball((.055, .085, .055)), (k * .205, .15, -.03)) for k in (1, -1)] + [(ball((.045, .06, .045)), (k * .215, .045, -.03)) for k in (1, -1)]
    TAIL = [ball((r, r * 1.5, r)) for r in (.03, .042, .046, .046, .042, .034, .022)] if who == "woman" else []

    def dress(M, on_back):
        """Puts the hair on the head for this pose. The ponytail hangs down, but never through the body or the floor. Lying on the back, it is tucked under the head."""
        for ob, v in HEAD: ob.matrix_world = M @ Matrix.Translation(v) @ Matrix.Diagonal((*ob["r"], 1))
        p, back = M @ Vector((0, .215, -.125)), (M.to_3x3() @ Vector((0, 0, -1))).normalized()
        if on_back: back = (M.to_3x3() @ Vector((0, -1, 0))).normalized()
        for i, ob in enumerate(TAIL):
            way = (back * (min(1.2, .3 + i * .3) if on_back else max(.12, .95 - i * .3)) + Vector((0, 0, -1))).normalized()
            if p.z < .05: way.z = max(way.z, 0); way = way.normalized() if way.length > .01 else back
            ob.matrix_world = Matrix.Translation(p) @ way.to_track_quat("Y", "Z").to_matrix().to_4x4() @ Matrix.Diagonal((*ob["r"], 1)); p = p + way * .052
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.rotation_euler = (math.pi / 2, 0, 0)
    sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = 4; sc.view_settings.view_transform = "Raw"
    for name in names:
        fn, yaw, w, h, size, cx, cz = ALL[name]
        if who == "mini":
            size, cz = size * 1.14, cz + .1
            a, b = {"child": (.22, .9), "dog": (0, .88), "cobra": (.22, 1), "catcow": (0, .9)}.get(name, (0, 1)); fn = lambda t, f=fn, a=a, b=b: f(a + (b - a) * t)
        n = 33 if name in more.LOOPED or name in FAR else 17
        arm.rotation_euler.z = math.radians(yaw); cam.data.ortho_scale = size; cam.location = (cx, -10, cz); sc.render.resolution_x, sc.render.resolution_y = w, h
        for i in range(n):
            M = cast.solve(fn(when(name, i, n))); cast.key(arm, M, 1); dress(Matrix.Rotation(math.radians(yaw), 4, "Z") @ M["head"], name in ("bridge", "crunch", "legraise", "bicycle", "hundred", "rollup", "teaser"))
            sc.render.filepath = os.path.join(out, f"{who}-{name}", f"{i:03}.png"); bpy.ops.render.render(write_still=True)
