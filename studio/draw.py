"""Draws the coaches in each guide pose with FLUX.2 klein, running locally in sd-server.

draw.py <guide folder> <output folder> [coach ...] [--moves a,b] [--stages 0,3,6]
"""
import argparse, base64, io, sys, time
from pathlib import Path
import httpx

SERVER = "http://127.0.0.1:8368/sdapi/v1/txt2img"
HERE = Path(__file__).parent
WHO = {"man": "the man", "woman": "the woman"}
STAGES = {"squat": 7, "lunge": 7, "jack": 6, "knees": 5, "pushup": 6, "bridge": 5, "plank": 1}
SAY = {
    "squat": "a bodyweight squat, both feet flat on the floor, arms reaching forward",
    "lunge": "a forward lunge, hands on hips",
    "jack": "a jumping jack, seen from the front",
    "knees": "running on the spot with high knees",
    "pushup": "a push-up on hands and toes, body in one straight line, seen from the side",
    "bridge": "a glute bridge, lying on the back with knees bent and feet flat on the floor, seen from the side",
    "plank": "a forearm plank, body in one straight line, seen from the side",
}
LOOK = ("Stylised semi-realistic 3D animated feature film render, soft studio light. Natural adult proportions, natural hands with five fingers. "
        "Plain clothing with no logos. Background: one flat, even, pure bright green (#00FF00) chroma key colour everywhere, no floor line, no shadow on the background.")


DRESS = {"man": "He wears a plain black crew-neck training t-shirt with thin marigold piping.", "woman": "She wears a plain teal crew-neck short-sleeved training t-shirt with thin marigold piping."}
FACES = {  # all drawn over the first one, so only the expression moves
    "talk1": "Only change the mouth: lips slightly parted, in the middle of saying a word. Everything else stays exactly the same.",
    "talk2": "Only change the mouth: open wide, saying a loud 'AH', upper teeth visible. Everything else stays exactly the same.",
    "smirk": "Only change the face: one eyebrow raised, a playful doubtful smirk, not believing an excuse. Everything else stays exactly the same.",
    "laugh": "Only change the face: a big happy open laugh, eyes smiling. Everything else stays exactly the same.",
    "proud": "Only change the face: a wide proud warm smile showing teeth. Everything else stays exactly the same.",
    "care": "Only change the face: a gentle, concerned look, eyebrows drawn together, mouth closed. Everything else stays exactly the same.",
}
WRONG = {"squat": "a bodyweight squat done badly, both knees collapsing inwards and touching each other, feet wide apart", "pushup": "a push-up done badly, hips sagging down towards the floor, lower back arched, seen from the side",
         "lunge": "a forward lunge done badly, upper body tipping far forward over the front leg, seen from the side"}


def faces(who, out, seed):
    base = out / f"{who}-face-calm.png"
    if not base.exists():
        draw(f"A waist-up portrait of {WHO[who]} from image 1, facing the camera, hands on hips, head near the top of the picture, confident friendly closed-mouth smile. Keep the face, hair and clothes of image 1. {DRESS[who]} {LOOK}", [HERE / "coaches" / f"{who}.png"], base, 640, 720, seed)
    for n, say in FACES.items():
        f = out / f"{who}-face-{n}.png"
        if not f.exists():
            draw(f"Edit image 1. {say} Same person, same pose, same framing, same flat green background.", [base], f, 640, 720, seed)
    f = out / f"{who}-pose-point.png"
    if not f.exists():
        draw(f"A knee-up picture of {WHO[who]} from image 1, pointing straight at the viewer with one hand, the other hand on the hip, playful confident smile. Keep the face, hair and clothes of image 1. {DRESS[who]} {LOOK}", [HERE / "coaches" / f"{who}.png"], f, 640, 800, seed)


def wrong(who, guides, out, seed):
    for move, say in WRONG.items():
        f = out / f"{who}-{move}-wrong.png"
        if not f.exists():
            w, h = (832, 544) if move == "pushup" else (640, 800)
            draw(f"Redraw {WHO[who]} from image 1 in exactly the pose, camera angle, size and position of the grey mannequin in image 2: {say}. Copy the mannequin's arms, legs, feet and back precisely. Keep the face, hair, body and clothes of image 1. {LOOK}",
                 [out / f"{who}-{move}-0.png", guides / f"{move}-wrong.png"], f, w, h, seed)


def b64(p):
    return base64.b64encode(Path(p).read_bytes()).decode()


def draw(prompt, refs, out, w, h, seed):
    t = time.time()
    r = httpx.post(SERVER, json=dict(prompt=prompt, width=w, height=h, steps=4, cfg_scale=1, seed=seed, extra_images=[b64(x) for x in refs]), timeout=600).json()
    if "images" not in r:
        print("failed", out.name, str(r)[:200], flush=True)
        return False
    out.write_bytes(base64.b64decode(r["images"][0]))
    print(out.name, f"{time.time() - t:.0f}s", flush=True)
    return True


def main():
    a = argparse.ArgumentParser()
    a.add_argument("guides", type=Path); a.add_argument("out", type=Path); a.add_argument("who", nargs="*", default=["man", "woman"])
    a.add_argument("--moves", default=",".join(STAGES)); a.add_argument("--stages"); a.add_argument("--seed", type=int, default=21); a.add_argument("--faces", action="store_true"); a.add_argument("--wrong", action="store_true")
    o = a.parse_args()
    o.out.mkdir(parents=True, exist_ok=True)
    if o.faces or o.wrong:
        for who in o.who: faces(who, o.out, o.seed) if o.faces else wrong(who, o.guides, o.out, o.seed)
        return
    for move in o.moves.split(","):
        for who in o.who:
            n = STAGES[move]
            w, h = (832, 544) if move in ("pushup", "bridge", "plank") else (640, 800)
            first = o.out / f"{who}-{move}-0.png"
            for i in [int(x) for x in o.stages.split(",")] if o.stages else range(n):
                f = o.out / f"{who}-{move}-{i}.png"
                if f.exists():
                    continue
                # stage 0 comes from the approved design; the rest follow stage 0, so size, light and clothes stay put
                src = HERE / "coaches" / f"{who}.png" if i == 0 else first
                draw(f"Redraw {WHO[who]} from image 1 in exactly the pose, camera angle, size and position of the grey mannequin in image 2: {SAY[move]}. "
                     f"Copy the mannequin's arms, legs, feet and head direction precisely. Keep the face, hair, body and clothes of image 1. {LOOK}",
                     [src, o.guides / f"{move}-{i}.png"], f, w, h, o.seed)


if __name__ == "__main__":
    main()
