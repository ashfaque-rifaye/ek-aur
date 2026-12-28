# Ek Aur!

*"One more!"* A home workout coach that counts your reps through the camera, hears your excuses in ten Indian languages, and talks you into one more.

**Try it: https://ek-aur-sage.vercel.app** (best on a phone). To look around without signing up for anything, open [the version with made-up data](https://ek-aur-sage.vercel.app/?sample=1#/today).

Built for the **Hit the Gym** track of the Sarvam Year-End Hackathon 2026.

## What it does

1. **Meet your coach.** Pick Arjun or Tara, a language, a goal, your days, and anything that hurts. Then give your best excuse and hear the answer.
2. **Get today's plan.** Three or four moves with no equipment. Finish your number and it grows next time. Miss it and it drops. Come back after a week and it starts lighter. Each number says why it changed.
3. **Train.** The coach shows the move, checks you are in the picture, then counts aloud. It notices half squats, caved-in knees and sagging hips.
4. **Make excuses.** Say one out loud mid-set. The first gets no mercy, the second gets a deal of three more, the third gets a rest. **Pain stops everything**, and that joint is left alone for three days.
5. **See it add up.** Streaks that respect rest days, reps per day, best sets, and a diary of every excuse and who won.

No camera? The coach sets the pace and you follow. Seven moves: squat, lunge, push-up, glute bridge, jumping jack, high knees, plank.

## How Sarvam is used

| Model | Job |
|---|---|
| **Saaras** `saaras:v4` | Turns the excuse into text, in the language you chose |
| **Prism** `sarvam-prism` | Judges it: tired, busy, bored, later, wants to stop, question, and separately, is this pain? |
| **Sarvam 105B** `sarvam-105b-conversations` | Writes the comeback, in character |
| **Bulbul** `bulbul:v4-flash` | Speaks as Arjun and Tara, and counts your reps |
| **Mayura** `mayura:v1` | Translated the coach's fixed lines from English into eight languages |

**What the models do not decide.** How many more reps to ask for, when to rest and when to stop are fixed rules in [`app/coach.py`](app/coach.py). Pain words stop the set even if the model misses them, and that reply is fixed text. The daily plan is plain code in [`plan.js`](app/static/js/plan.js).

## Privacy

- The camera picture is read on your device by MediaPipe and never leaves it.
- Your voice is sent to Sarvam only to be understood and answered.
- Your plan, log and diary live in your browser. You can download or delete them.

## Run it

```
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt    # macOS or Linux: .venv/bin/pip
copy .env.example .env                           # then put your Sarvam key in .env
.venv/Scripts/python -m uvicorn app.server:app --port 8766
```

Open http://127.0.0.1:8766. Phones need an `https` address before the browser allows the camera.

To put it online, `vercel.json` serves the pages directly and sends `/api/*` to Python on Vercel; set `SARVAM_API_KEY` there. The `Dockerfile` runs the same app anywhere else.

Tests: `python -m pytest tests` and `node --test tests/*.test.mjs`. They cost nothing: Sarvam is replaced by a stand-in.

## How the pictures were made

Every exercise is a movement written in Blender (`studio/moves.py`), so the form is deliberate. A plain faceless figure is rendered at each stage. FLUX.2 klein 4B, running on a laptop, turns it into the coach in two passes: the first keeps the pose, the second gives it the film look. Each drawing is measured against the guide's outline and redrawn if it drifts (`studio/draw.py`). `studio/cut.py` cuts them out. The same movements, seen from many camera angles, test the rep counter.

## Limits

- Rep counting is tested on simulated body points, not yet on many real people. Good light and a full view of your body matter.
- It is a coach for healthy beginners, not medical advice.

## Credits

Sarvam AI. MediaPipe Pose (Apache 2.0). FLUX.2 klein 4B (Apache 2.0). Fonts: Anek and DM Mono (OFL).
