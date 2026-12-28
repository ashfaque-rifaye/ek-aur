# Ek Aur!

*"One more!"* A home fitness coach that shows you the move, corrects you through the camera, hears your excuses in ten Indian languages, and talks you into one more.

**Try it: https://ek-aur-sage.vercel.app** (best on a phone). To look around without signing up for anything, open [the version with made-up data](https://ek-aur-sage.vercel.app/?sample=1#/today).

Built for the **Hit the Gym** track of the Sarvam Year-End Hackathon 2026.

## What it does

**A coach who shows you.** 28 moves, no equipment: legs, arms, back, abs, breath and stretches. Arjun and Tara are filmed doing every one of them, at normal speed or slow.

**A coach who watches you.** Your camera counts the reps. When your knees cave in, your heels lift, your hips sag or your chest drops, that part lights up on the screen, the coach says it aloud and shows the right position. Fix it and you hear about that too. Struggle through a set and you are offered a gentler version of the move.

**A coach who argues.** Make an excuse out loud mid-set. The first gets no mercy, the second gets a deal of three more, the third gets a rest.

**A coach who takes pain seriously.** Say it hurts and everything stops. That part is rested for three days, the plan changes around it, and the coach asks again before anything comes back. Chest pain, fainting or trouble breathing gets one answer: stop, and get medical help.

**A personal trainer for the rest of the day.** Tap the coach on any page and just talk, in ten languages: "make today lighter", "swap the plank", "I drank two glasses of water", "I ate two rotis and dal", "how am I doing?", "my knee hurts". The app does it, says so, and lets you undo it.

**And the things a fitness app needs:**

- A daily plan of 5, 10 or 20 minutes with a warm-up and a cool-down. Each number says why it changed: finish and it grows, miss and it drops, vanish for a week and it starts lighter
- Four 12-session programs, five quick workouts, and your own
- A daily check-in that lightens or adds to the day
- Food by voice with rough protein and energy, a simple plate, and water
- Streaks that respect rest days, clean-rep score, best sets, a calendar, badges, weight, and a diary of every excuse and who won
- Calendar reminders, no-jumping mode for flats with neighbours, works offline after the first visit
- No camera? The coach sets the pace and you follow

## How Sarvam is used

| Model | Job |
|---|---|
| **Saaras** `saaras:v4` | Turns the excuse into text, in the language you chose |
| **Prism** `sarvam-prism` | Judges it: tired, busy, bored, later, wants to stop, question, and separately, is this pain? Outside a workout it works out what you want done: seven answers from one call |
| **Sarvam 105B** `sarvam-105b-conversations` | Writes the comeback, in character, and turns "do roti aur dal" into a list with rough numbers |
| **Bulbul** `bulbul:v4-flash` | Speaks as Arjun and Tara, and counts your reps |
| **Mayura** `mayura:v1` | Translated the coach's fixed lines from English into eight languages. Every line was translated back and read |

**What the models do not decide.** How many more reps to ask for, when to rest and when to stop are fixed rules in [`app/coach.py`](app/coach.py). Pain words stop the set even if the model misses them, and that reply is fixed text. Which body part needs correcting is measured from joint positions in [`reps.js`](app/static/js/reps.js). The daily plan is plain code in [`plan.js`](app/static/js/plan.js).

## Privacy

- The camera picture is read on your device by MediaPipe and never leaves it.
- Your voice is sent to Sarvam only to be understood and answered.
- When you ask how you are doing, the few numbers needed for the answer go with the question. Nothing else does.
- Your plan, log, food, weight and diary live in your browser. You can download or delete them.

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

## How the coaches were filmed

Nobody was filmed. Every exercise is a movement written in Blender ([`studio/moves.py`](studio/moves.py), [`studio/more.py`](studio/more.py)), so the form is deliberate. A plain figure performs it as a depth film ([`studio/controls.py`](studio/controls.py)). Wan 2.1 VACE 1.3B, an open video model running on an 8 GB laptop, turns that into the coach moving, using one picture of them for the look ([`studio/shoot.py`](studio/shoot.py)). [`studio/cut.py`](studio/cut.py) cuts out every frame, so the film can follow *your* depth while you train. The coaches' faces were drawn with FLUX.2 klein 4B.

The same movements, seen from many camera angles, test the rep counter: 64 made-up recordings of 28 moves.

When a head moves fast, a small video model smears the face. So lunges and side bends are filmed at half speed, one way only, and played back both ways. Where a face still smeared, [`studio/faces.py`](studio/faces.py) carries the sharp face over from the nearest clean picture of the same film.

## Limits

- Rep counting and corrections are tested on simulated body points and drawn people, not yet on many real people. Good light and a full view of your body matter.
- Food and energy numbers are rough guesses from a spoken description.
- It is a coach for healthy beginners, not medical advice.

## Credits

Sarvam AI. MediaPipe Pose (Apache 2.0). Wan 2.1 and VACE (Apache 2.0). FLUX.2 klein 4B (Apache 2.0). Fonts: Anek and DM Mono (OFL).
