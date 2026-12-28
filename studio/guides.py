"""Renders the faceless guide figure at each stage of each move: blender -b -P guides.py -- <folder> <man|woman> [move ...]"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import cast, moves

out, who, *only = sys.argv[sys.argv.index("--") + 1:]
S = lambda n: [i / (n - 1) for i in range(n)]
# move: (pose for a stage, stages, turn in degrees, width, height, picture size in metres, middle x, middle z)
JOBS = {
    "squat": (moves.squat_pose, S(7), 52, 640, 800, 1.95, 0, .86),
    "lunge": (lambda d: moves.lunge_pose(d, 1), S(7), 68, 640, 800, 1.95, 0, .86),
    "jack": (lambda d: moves.jack(d / 2), S(6), 0, 640, 800, 2.1, 0, .98),
    "knees": (lambda d: moves.knees(d / 4), S(5), 38, 640, 800, 1.95, 0, .88),
    "pushup": (moves.pushup_pose, S(6), 66, 832, 544, 1.95, .1, .42),
    "bridge": (moves.bridge_pose, S(5), 66, 832, 544, 1.75, -.05, .36),
    "squat-wrong": (lambda d: moves.squat_pose(d, False), [1], 32, 640, 800, 1.95, 0, .86),
    "pushup-wrong": (lambda d: moves.pushup_pose(d, False), [.35], 66, 832, 544, 1.95, .1, .42),
    "lunge-wrong": (lambda d: moves.lunge_wrong(d), [.25], 68, 640, 800, 1.95, 0, .86),
    "plank": (lambda d: moves.plank(d / 4), [0], 66, 832, 544, 1.95, .1, .42),
}
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.world = bpy.data.worlds.new("w"); sc.world.color = (.9, .9, .92)
arm, obs = cast.make(who)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; cam.rotation_euler = (math.pi / 2, 0, 0)
sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sun.data.energy = 3; sun.rotation_euler = (.75, .5, 0); sc.collection.objects.link(sun)
sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = 8; sc.view_settings.view_transform = "Standard"
sc.render.film_transparent = False
for name, (fn, stages, yaw, w, h, size, cx, cz) in JOBS.items():
    if only and name not in only: continue
    arm.rotation_euler.z = math.radians(yaw)
    cam.data.ortho_scale = size; cam.location = (cx, -10, cz)
    sc.render.resolution_x, sc.render.resolution_y = w, h
    for i, d in enumerate(stages):
        cast.key(arm, cast.solve(fn(d)), 1)
        sc.render.filepath = os.path.join(out, f"{who}-{name}.png" if name.endswith("wrong") else f"{who}-{name}-{i}.png")
        bpy.ops.render.render(write_still=True)
