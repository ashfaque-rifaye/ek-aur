# Ek Aur!

*"One more!"* A home fitness coach that shows you the move, corrects you through the camera, hears your excuses in ten Indian languages, and talks you into one more.

**Try it: https://ek-aur-sage.vercel.app** (best on a phone). To look around first, open [the version with made-up data](https://ek-aur-sage.vercel.app/?sample=1#/today).

Built for the **Hit the Gym** track of the Sarvam Year-End Hackathon 2026.

## Test it in two minutes

These links open with made-up data, so you can skip the setup. Chrome on an Android phone or a laptop works best.

1. **Do a squat.** Open [Squat](https://ek-aur-sage.vercel.app/?sample=1#/moves/squat), tap **Try five**, then **Use the camera**. Stand two big steps back so your whole body shows. Go down halfway once: it should not count, and the coach tells you.
2. **Make an excuse.** Leave **Hear my excuses as I go** ticked. Halfway through, say "kal se pakka" or "I'm tired". The coach cheers you up out loud. Then say "my knee hurts" and see what happens.
3. **Ask your trainer.** Open [Coach](https://ek-aur-sage.vercel.app/?sample=1#/talk) and say or type "I ate two rotis and dal", then "make today lighter".
4. **See the advice.** Open [You](https://ek-aur-sage.vercel.app/?sample=1#/you) for the dashboard, and [Kids mode](https://ek-aur-sage.vercel.app/?sample=1#/kids) to meet Mini.

No camera? Tap **Go without it** and follow the coach's pace.

## What it does

**A coach who shows you.** 36 moves, no equipment: legs, arms, back, abs, breath, yoga, Pilates and stretches. Arjun and Tara are filmed doing every one of them, at normal speed or slow.

**A way in for everyone.** Seven styles: strength, cardio, boxing, yoga, Pilates, stretching, and a gentle one with no floor work and no jumping. Each has three levels, from a first day to properly hard.

**Kids mode.** Mini, a cartoon child, hops like a frog and stands like a flamingo; children copy and collect stars. No corrections, no calories, no weight, and the microphone stays off.

**A coach who watches you.** Your camera counts the reps. When your knees cave in, your heels lift, your hips sag or your chest drops, that part lights up on the screen, the coach says it aloud and shows the right position. Fix it and you hear about that too. Struggle through a set and you are offered a gentler version of the move.

**Something to know after every rep.** Clean or not, how long it took, your share of clean reps so far, and roughly how many calories you have burnt. Never in Kids mode.

**A coach on your side.** Make an excuse out loud mid-set. The first gets a kind word and a smile, the second a shorter set, the third a full rest.

**A coach who takes pain seriously.** Say it hurts and the set stops. The coach comforts you, asks how it feels, and offers gentler moves that leave that part alone. If it stays, it puts a check-in in your calendar or finds a physio nearby. Changing the plan comes last, and the coach asks again before anything comes back. Chest pain, fainting or trouble breathing gets one answer: stop, and get medical help.

**A personal trainer for the rest of the day.** Tap the coach on any page and just talk, in ten languages: "make today lighter", "swap the plank", "I drank two glasses of water", "I ate two rotis and dal", "how am I doing?", "my knee hurts". The app does it, says so, and lets you undo it.

**A dashboard that has opinions.** The You page turns every workout into findings and one next step: which move keeps slipping, which part you have ignored for two weeks, your favourite excuse and a way round it, how this week compares, and how close the next level is. Ten solid workouts open it. Plain rules, in [`insights.js`](app/static/js/insights.js), so every sentence traces back to a number.

**Your heart, live.** Pair a chest strap, or a watch that broadcasts its heart rate, over Bluetooth. The number sits on the workout screen, the coach slows you down when it stays too high, and a rest waits until it settles.

**Your other apps.** Open an export from Strava, Apple Health or Garmin Connect, or any .tcx or .gpx file, and your runs, walks, steps and resting heart rate join the dashboard. Any Ek Aur! workout can be saved as a .tcx file to upload there. No accounts are linked: the files are read in the browser.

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
- When you talk to the coach outside a workout, a few Ek Aur! numbers go with the question so the answer can use them. Heart rate and anything from other apps never do.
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

The same movements, seen from many camera angles, test the rep counter: 84 made-up recordings of 38 moves.

When a head moves fast, a small video model smears the face. So lunges and side bends are filmed at half speed, one way only, and played back both ways. Where a face still smeared, [`studio/faces.py`](studio/faces.py) carries the sharp face over from the nearest clean picture of the same film.

## Limits

- Rep counting and corrections are tested on simulated body points and about 15 stock clips of real people, not yet on many people at home. Good light and a full view of your body matter.
- Live heart rate was tested with a stand-in for a strap, not yet with a real one. It needs Chrome or Edge on Android, Windows or Mac; iPhones do not allow Bluetooth in browsers. Zones use a common age estimate and can be ten beats out.
- Importing was tested on sample files written to match each app's format, not on a real person's export.
- Google Fit, Health Connect and Strava are not linked live. Google Fit closes at the end of 2026, Health Connect has no web access, and Strava does not allow its API data to be used with AI.
- Food and energy numbers are rough guesses from a spoken description.
- It is a coach for healthy people, not medical advice. Kids mode needs a grown-up nearby.

## Credits

Sarvam AI. MediaPipe Pose (Apache 2.0). Wan 2.1 and VACE (Apache 2.0). FLUX.2 klein 4B (Apache 2.0). Fonts: Anek and DM Mono (OFL).
