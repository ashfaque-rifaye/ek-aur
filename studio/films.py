"""Renders the guide figure moving, for the video model to follow: blender -b -P films.py -- <folder> <man|woman|check> [move ...]

With "check", draws four moments of each move for a quick look."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector
import cast, more

out, who, *only = sys.argv[sys.argv.index("--") + 1:]
check = who == "check"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.world = bpy.data.worlds.new("w"); sc.world.color = (.9, .9, .92)
arm, obs = cast.make(os.environ.get("LOOK", "man") if check else who)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; cam.rotation_euler = (math.pi / 2, 0, 0)
sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sun.data.energy = 3; sun.rotation_euler = (.75, .5, 0); sc.collection.objects.link(sun)
sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = 4 if check else 8; sc.view_settings.view_transform = "Standard"
heads = {}
if "mini" in (who, os.environ.get("LOOK")):  # her own head, drawn from the front and the side, rides on the neck: the video model copies faces, it does not invent them
    for view, (iw, ih, px, py, k) in {"front": (275, 246, 118, 204, .00218), "side": (302, 243, 146, 228, .00198)}.items():
        me = bpy.data.meshes.new(view); me.from_pydata([((x - px) * k, 0, (py - y) * k) for x, y in ((0, ih), (iw, ih), (iw, 0), (0, 0))], [], [(0, 1, 2, 3)])
        uv = me.uv_layers.new()
        for l, q in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = q
        m = bpy.data.materials.new(view); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); m.surface_render_method = "BLENDED"
        im, em, tr, mx, o = (t.nodes.new("ShaderNode" + n) for n in ("TexImage", "Emission", "BsdfTransparent", "MixShader", "OutputMaterial"))
        im.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mini", view + ".png"))
        for a, b in ((im.outputs[0], em.inputs[0]), (im.outputs[1], mx.inputs[0]), (tr.outputs[0], mx.inputs[1]), (em.outputs[0], mx.inputs[2]), (mx.outputs[0], o.inputs[0])): t.links.new(a, b)
        me.materials.append(m); heads[view] = bpy.data.objects.new(view, me); sc.collection.objects.link(heads[view])


def wear(M, yaw):
    """Puts the head picture on the neck, turned the way the head leans on screen."""
    H = Matrix.Rotation(math.radians(yaw), 4, "Z") @ M["head"] @ cast.REST["head"].inverted(); chin, up = H @ Vector((0, 0, 1.32)), H.to_3x3() @ Vector((0, 0, 1))
    for v, ob in heads.items():
        ob.hide_render = (v == "side") != (yaw > 40)
        ob.matrix_world = Matrix.Translation((chin.x, chin.y - .14, chin.z)) @ Matrix.Rotation(math.atan2(up.x, up.z), 4, "Y")


for name, (fn, yaw, w, h, size, cx, cz) in {**more.STAGED, **more.LOOPED}.items():
    if only and name not in only: continue
    loop = name in more.LOOPED
    if who == "mini":  # a bigger head needs more room, and must not go through the floor
        size, cz = size * 1.14, cz + .1
        a, b = {"child": (.22, .9), "dog": (0, .88), "cobra": (.22, 1), "catcow": (0, .9)}.get(name, (0, 1)); fn = lambda t, f=fn, a=a, b=b: f(a + (b - a) * t)
    n = 4 if check else 33 if loop else 17
    arm.rotation_euler.z = math.radians(yaw)
    cam.data.ortho_scale = size; cam.location = (cx, -10, cz)
    sc.render.resolution_x, sc.render.resolution_y = (w // 2, h // 2) if check else (w, h)
    for i in range(n):
        t = (.21 + i / 4) % 1 if check and loop else i / (n - 1)
        M = cast.solve(fn(t)); cast.key(arm, M, 1)
        if heads: wear(M, yaw)
        sc.render.filepath = os.path.join(out, f"{name}-{i}.png") if check else os.path.join(out, f"{who}-{name}", f"{i:03}.png")
        bpy.ops.render.render(write_still=True)
