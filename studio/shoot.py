"""Draws the coach moving. Wan 2.1 VACE on this laptop follows a guide film and copies the look from one coach picture.
The model server listens on port 8369: sd-server --diffusion-model vace-1.3b --t5xxl umt5 --vae wan21 --lora-model-dir lora"""
import base64, io, subprocess, sys, time
from pathlib import Path
import httpx
from PIL import Image

URL = "http://127.0.0.1:8369/sdcpp/v1/"
SID, CAUS = "Wan2_1_self_forcing_sid_v2_1_3B_lora_rank_32_fp16.safetensors", "Wan21_CausVid_bidirect2_T2V_1_3B_lora_rank32.safetensors"
LOOK = {"mini": "a cheerful eight year old Indian girl with a big round head, big brown eyes, big friendly smile and black hair in two short pigtails with red hair ties, wearing a sunny yellow t-shirt with a red star on it, blue joggers and red trainers",
        "woman": "a beautiful lean athletic fair-skinned woman with a long chestnut brown ponytail and big brown eyes, wearing a teal t-shirt with thin orange piping, black leggings and white trainers",
        "man": "a handsome lean athletic fair-skinned man with short swept dark brown hair and light stubble, wearing a fitted black t-shirt with thin orange piping, black joggers and white trainers"}


def b64(im):
    if isinstance(im, (str, Path)): return base64.b64encode(Path(im).read_bytes()).decode()
    b = io.BytesIO(); im.save(b, "PNG"); return base64.b64encode(b.getvalue()).decode()


def shoot(out, prompt, first, guide, last=None, seed=7, steps=6, lora=SID, weight=1.0, cfg=1.0, shift=5.0, strength=1.0, sampler="euler", neg=""):
    """Asks for one film and unpacks it into numbered pictures."""
    w, h = (guide[0] if not isinstance(guide[0], (str, Path)) else Image.open(guide[0])).size
    body = dict(prompt=prompt, negative_prompt=neg, width=w, height=h, seed=seed, video_frames=len(guide), fps=16, vace_strength=strength, init_image=b64(first), control_frames=[b64(g) for g in guide],
                output_format="avi", output_compression=97, lora=[dict(path=lora, multiplier=weight)] if lora else [], sample_params=dict(sample_method=sampler, sample_steps=steps, flow_shift=shift, guidance=dict(txt_cfg=cfg)))
    if last: body["end_image"] = b64(last)
    r = httpx.post(URL + "vid_gen", json=body, timeout=120); r.raise_for_status(); job = r.json(); t = time.time()
    while True:
        time.sleep(1); s = httpx.get(URL + "jobs/" + job["id"], timeout=60).json()
        if s["status"] in ("completed", "failed", "cancelled"): break
    if s["status"] != "completed": raise RuntimeError(str(s.get("error"))[:400])
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    for f in out.glob("*.png"): f.unlink()
    (out / "film.avi").write_bytes(base64.b64decode(s["result"]["b64_json"]))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out / "film.avi"), str(out / "%03d.png")], check=True)
    return round(time.time() - t)


DOES = {  # what the coach is doing, in words the model can use
    "squat": "%s does a deep squat with straight arms stretched forward.", "sumo": "%s does a wide sumo squat facing the camera, feet wide apart, toes turned out.", "calf": "%s does calf raises, standing tall and rising onto the toes.",
    "fold": "%s does a standing forward fold, bending at the hips and hanging down towards the toes, side view.", "pushup": "%s does a push-up on the floor, side view, body in one straight line.", "kneepush": "%s does a knee push-up on the floor, knees on the ground, side view.",
    "bridge": "%s does a glute bridge, lying on the back with knees bent and feet flat, lifting the hips, side view.", "crunch": "%s does an abdominal crunch, lying on the back with knees bent, both hands behind the head and elbows out, no arms on the floor, side view.",
    "legraise": "%s does lying leg raises, lying flat on the back and lifting both straight legs, side view.", "superman": "%s does the superman exercise, lying face down and lifting straight arms and legs, side view.", "cobra": "%s does the cobra yoga stretch, lying face down and lifting the chest with straight arms, side view.",
    "catcow": "%s does the cat cow stretch on hands and knees, rounding and arching the back, side view.", "dog": "%s does the downward facing dog yoga pose, hands and feet on the floor and hips high, side view.", "child": "%s does the child's pose yoga stretch, kneeling and folded forward with arms stretched on the floor, side view.",
    "plank": "%s holds a forearm plank, elbows on the floor, body in one straight line, side view.", "lunge": "%s does forward lunges with hands on the hips.", "sidelunge": "%s does side lunges facing the camera, bending one knee with the other leg straight.",
    "jack": "%s does jumping jacks facing the camera, arms swinging overhead.", "knees": "%s runs on the spot with high knees.", "buttkick": "%s runs on the spot, kicking the heels up behind.", "jumpsquat": "%s does jump squats, squatting and jumping up.",
    "punch": "%s throws boxing punches with both fists, in a boxing stance.", "crosscrunch": "%s does standing cross crunches, hands behind the head, bringing knee to opposite elbow.", "armcircle": "%s makes big arm circles with straight arms, facing the camera.",
    "sidebend": "%s does standing side bends facing the camera, one arm reaching overhead.", "birddog": "%s does the bird dog exercise on hands and knees, stretching one arm forward and the opposite leg back, side view.",
    "climber": "%s does mountain climbers in a push-up position, driving one knee to the chest, side view.", "bicycle": "%s does bicycle crunches, lying on the back with both hands behind the head and elbows out, no arms on the floor, pedalling the legs, side view."}
DOES |= {"warrior": "%s holds the warrior two yoga pose facing the camera, feet very wide, one knee bent, both arms stretched out level to the sides.", "tree": "%s holds the tree yoga pose facing the camera, balancing on one leg with the other foot on the inner thigh, palms together overhead.",
    "chair": "%s holds the chair yoga pose, knees bent, both straight arms raised up beside the ears.", "triangle": "%s holds the triangle yoga pose facing the camera, legs wide and straight, bending to the side with one hand on the shin and the other arm straight up.",
    "hundred": "%s does the pilates hundred, lying on the back with head, shoulders and straight legs lifted, straight arms alongside the body, side view.", "rollup": "%s does a pilates roll-up on the floor, rolling up from lying flat to sitting and reaching for the toes, side view.",
    "swim": "%s does the pilates swimming exercise, lying face down, lifting one arm and the opposite leg, side view.", "teaser": "%s does the pilates teaser, balancing on the seat in a V shape with straight legs lifted and arms reaching forward, side view.",
    "star": "%s does star jumps, crouching down and jumping up with arms and legs spread wide.", "frog": "%s does frog jumps, squatting low with both hands on the floor, then hopping up high."}
SHORT = {"warrior", "tree", "chair", "triangle", "hundred", "rollup", "teaser", "squat", "sumo", "calf", "fold", "pushup", "kneepush", "bridge", "crunch", "legraise", "superman", "cobra", "catcow", "dog", "child", "plank"}  # filmed from start to far end; the rest go once round


def words(who, move):
    he = "He" if who == "man" else "She"
    return f"3D animated feature film render of {LOOK[who]}. {DOES[move] % he} Full body, soft studio light, detailed skin, hair and fabric, plain solid bright green background."


ON_BACK = {"hundred", "rollup", "teaser", "bridge", "crunch", "legraise", "bicycle"}
HANDS_UP = {"crunch", "bicycle"}  # "back" is the bridge picture with the arms painted out; with them in, the coach grew a third arm


SWAY = ("lunge", "sidelunge", "sidebend", "crosscrunch")


def unfold(folder):
    """Turns a film from far left to far right into a full round: the way back is the same pictures in reverse."""
    f = [p.read_bytes() for p in sorted(folder.glob("[0-9]*.png"))]
    for i in range(33):
        t = (i % 32) / 32; t = .46 - t if t < .23 else 1.46 - t if t > .73 else t
        (folder / f"{i + 1:03}.png").write_bytes(f[min(32, max(0, round((t - .23) * 64)))])


def reference(art, who, w, h, move=""):
    """One picture of the coach at the same scale and shape: standing for tall films, stretched out for wide ones, face up when the move is."""
    own = Path(art) / f"{who}-{move}-ref.png"  # a clean picture of this very move, made from an earlier take
    if own.exists(): return Image.open(own).convert("RGB").resize((w, h), Image.LANCZOS)
    im = Image.open(Path(art) / f"{who}-{'back' if move in HANDS_UP else 'bridge' if move in ON_BACK else 'pushup' if w > h else 'squat'}-0.png").convert("RGB"); k = min(w / im.width, h / im.height)
    o = Image.new("RGB", (w, h), im.getpixel((20, 20))); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); o.paste(im, ((w - im.width) // 2, (h - im.height) // 2)); return o


if __name__ == "__main__":  # shoot.py <guides> <out> <coach pictures> [who-move[:seed] ...]
    guides, out, art, *only = sys.argv[1:]
    todo = only or [f"{who}-{m}" for m in ("squat", "jack", "pushup", "lunge", "bridge", *[m for m in DOES if m not in ("squat", "jack", "pushup", "lunge", "bridge")]) for who in ("woman", "man")]
    for name in todo:
        name, _, seed = name.partition(":"); who, move = name.split("-"); n = 17 if move in SHORT else 33
        if not only and len(list((Path(out) / name).glob("*.png"))) == n: continue
        src = Path(guides) / name; src = src if src.exists() else Path(guides) / move  # stick guides are the same for both coaches
        while len(g := sorted(src.glob("*.png"))) < n: time.sleep(4)
        time.sleep(1); w, h = Image.open(g[0]).size
        try:
            took = shoot(Path(out) / name, words(who, move), reference(art, who, w, h, move), g, seed=int(seed or 7)); f = sorted((Path(out) / name).glob("*.png"))
            if move in SWAY: unfold(Path(out) / name)
            if n == 17 and len(f) == 33:
                for i, p in enumerate(f): p.unlink() if i % 2 else p.replace(p.with_name(f"{i // 2 + 1:03}.png"))
            print(name, took, "s", flush=True)
        except Exception as e: print(name, "failed", e, flush=True)
