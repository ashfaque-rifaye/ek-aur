"""Renders the guide figure moving, for the video model to follow: blender -b -P films.py -- <folder> <man|woman|check> [move ...]

With "check", draws four moments of each move for a quick look."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import cast, more

out, who, *only = sys.argv[sys.argv.index("--") + 1:]
check = who == "check"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.world = bpy.data.worlds.new("w"); sc.world.color = (.9, .9, .92)
arm, obs = cast.make("man" if check else who)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; cam.rotation_euler = (math.pi / 2, 0, 0)
sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sun.data.energy = 3; sun.rotation_euler = (.75, .5, 0); sc.collection.objects.link(sun)
sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = 4 if check else 8; sc.view_settings.view_transform = "Standard"
for name, (fn, yaw, w, h, size, cx, cz) in {**more.STAGED, **more.LOOPED}.items():
    if only and name not in only: continue
    loop = name in more.LOOPED
    n = 4 if check else 33 if loop else 17
    arm.rotation_euler.z = math.radians(yaw)
    cam.data.ortho_scale = size; cam.location = (cx, -10, cz)
    sc.render.resolution_x, sc.render.resolution_y = (w // 2, h // 2) if check else (w, h)
    for i in range(n):
        t = (.21 + i / 4) % 1 if check and loop else i / (n - 1)
        cast.key(arm, cast.solve(fn(t)), 1)
        sc.render.filepath = os.path.join(out, f"{name}-{i}.png") if check else os.path.join(out, f"{who}-{name}", f"{i:03}.png")
        bpy.ops.render.render(write_still=True)
