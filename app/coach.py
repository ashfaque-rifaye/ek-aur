"""Who the coaches are, how they speak, and the rules for answering an excuse.

The rules (stop for pain, how many more reps to ask for) are plain code. The model only chooses the words.
"""

LANGS = {
    "hi-IN": "everyday spoken Hinglish, writing every single word in Devanagari, including English words and names (स्क्वाट, रेस्ट, फ़ोन)",
    "en-IN": "simple Indian English", "ta-IN": "everyday spoken Tamil in Tamil script", "te-IN": "everyday spoken Telugu in Telugu script",
    "kn-IN": "everyday spoken Kannada in Kannada script", "ml-IN": "everyday spoken Malayalam in Malayalam script",
    "mr-IN": "everyday spoken Marathi in Devanagari", "bn-IN": "everyday spoken Bengali in Bengali script",
    "gu-IN": "everyday spoken Gujarati in Gujarati script", "pa-IN": "everyday spoken Punjabi in Gurmukhi script",
}

COACHES = {
    "arjun": {
        "name": "Arjun", "gender": "man", "voice": "kabir_hi_conversational", "voice_en": "dev_en_conversational", "pace": 1.05,
        "is": "Arjun, a charming, upbeat fitness coach in his late twenties. Playful, big-hearted, always on the person's side, and good at making tired people smile.",
    },
    "tara": {
        "name": "Tara", "gender": "woman", "voice": "ritu_hi_conversation", "voice_en": "simran_en_conversation", "pace": 1.05,
        "is": "Tara, a bright, witty fitness coach in her late twenties. Warm, quick, funny, always on the person's side, and good at lifting a bad mood.",
    },
}

KINDS = {
    "tired": "Says they are tired, weak, sweating, breathless in the normal way, or cannot do more",
    "busy": "Says there is no time, a call, work, or something else to do",
    "bored": "Says it is boring, or they do not feel like it",
    "later": "Promises to do it later, tomorrow or on Monday",
    "quit": "Clearly asks to stop or end the workout",
    "ready": "Agrees, is ready, or is happy to continue",
    "question": "Asks the coach a question",
    "other": "Anything else, or unclear speech",
}

QUESTIONS = {
    "kind": {"type": "choice", "instructions": "A person is exercising with a coach. What are they saying?", "criteria": KINDS},
    "pain": {"type": "noul", "instructions": "Does the person report pain, an injury, dizziness, chest trouble, or feeling unwell? Normal tiredness and burning muscles do not count.",
             "criteria": {"true": "They mention pain, hurt, injury, dizziness, chest pain, nausea or trouble breathing", "false": "They are only tired, sweating, bored, busy or joking"}},
}

# words that always stop the set, whatever the model thinks
PAIN_WORDS = ("dard", "दर्द", "मोच", "चोट", "चक्कर", "सीने", "pain", "hurt", "injur", "dizzy", "chest", "faint", "வலி", "மயக்க", "నొప్పి", "ನೋವು", "വേദന", "दुखत", "ব্যথা", "દુખ", "ਦਰਦ")


def pain(text, chance):
    t = text.lower()
    return chance >= .45 or any(w in t for w in PAIN_WORDS)


def decide(kind, hurts, excuses, left):
    """What happens next. excuses: how many came before this one in the set. left: reps still to do."""
    if hurts:
        return {"do": "stop", "more": 0}
    if kind == "quit":
        return {"do": "last", "more": min(left, 2)} if excuses < 1 and left > 0 else {"do": "end", "more": 0}
    if kind in ("tired", "busy", "bored", "later"):
        # first excuse: a kind word and carry on. second: a shorter set. third: rest.
        if excuses == 0:
            return {"do": "push", "more": left}
        if excuses == 1:
            return {"do": "deal", "more": min(left, 3)}
        return {"do": "rest", "more": 0}
    return {"do": "go", "more": left}


ORDERS = {
    "push": "First show in a few warm words that you understand how they feel. Then make them smile and invite them to carry on, gently. {more} more are left and that does not change: if you say a number, say {more}. Do not talk about resting. Never scold or doubt them.",
    "deal": "Be kind first: everybody has days like this. Make them smile, then say the set is shorter now: just {more} more, slowly, and then a full rest. Do not call it a deal.",
    "rest": "They have tried honestly. Praise them and tell them to rest now.",
    "last": "Ask for just {more} more before they stop.",
    "end": "Accept it with good grace, praise what they did, and say you will see them tomorrow.",
    "go": "Answer in a few words and get them moving again.",
}


# The kind of comeback we want: takes the person's own words and turns them around in one breath.
TASTE = {
    "hi-IN": ["कल से पक्का → कल भी मिलेंगे! आज का मज़ा आज लेते हैं, मैं साथ हूँ ना।", "थक गया → इतनी मेहनत की है, थकान तो होगी ही! साँस लो, आराम से चलते हैं।", "मीटिंग है → मीटिंग भी जीत लेंगे! पहले थोड़ा वक़्त सिर्फ़ अपने लिए।", "मन नहीं है → होता है यार, सबके साथ। चलो धीरे धीरे, मूड भी साथ आ जाएगा।"],
    "en-IN": ["From tomorrow → Tomorrow too! Let's enjoy today first, I'm right here.", "I'm tired → Of course you are, you've worked hard! Breathe, we'll go easy.", "I have a meeting → You'll win that meeting. A little time for yourself first!", "I don't feel like it → Happens to all of us. Come slowly, the mood will catch up."],
}


def prompt(coach, lang, name, move, done, target, order, past, chatting=False):
    c = COACHES[coach]
    old = f' Earlier excuses from their diary, only mention one if it makes a really good joke: {"; ".join(past[-3:])}.' if past else ""
    now = f"They are doing {move}: {done} of {target} done." if move else "They are not exercising right now."
    who = f"The person's name is {name}." if name else "You do not know their name."
    return (
        f'You are {c["is"]} You are a {c["gender"]}, so use the matching grammar for yourself. You coach a beginner at home by voice. {who} {now}{old}\n'
        f'Reply in {LANGS[lang]}. {"At most two short sentences, 25 words at most" if chatting else "One or two very short sentences, 16 words at most, because they are out of breath"}. It will be spoken aloud, so no emoji, lists, brackets or stage directions.\n'
        f"Examples of your humour, for tone only, never repeat them: {' | '.join(TASTE.get(lang, TASTE['en-IN']))}\n"
        "Pick up one thing they actually said and answer it the way a kind, funny friend would. Feeling first, then the cheering up. Plain words, one idea, never sarcastic, never doubting them. "
        "Never threaten, and never insult their body, weight, religion, gender or family. Never mention doctors, medicine or diets unless they ask about health; then say you are only a coach and a doctor can help. "
        "Do not state any number except one given to you. Avoid guessing whether the person is a man or a woman.\n"
        f"Your job in this reply: {order}")


# Kind words first. The questions, the gentler moves and the help come on the next screen.
STOP = {
    "hi-IN": "अरे! रुको, आराम से बैठ जाओ। गहरी साँस लो, मैं यहीं हूँ।",
    "en-IN": "Oh no! Stop, and sit down slowly. Take a deep breath, I'm right here.",
    "ta-IN": "ஐயோ! நிறுத்துங்க, மெதுவா உட்காருங்க. நல்லா மூச்சு விடுங்க, நான் இங்கேயே இருக்கேன்.",
    "te-IN": "అయ్యో! ఆగండి, నెమ్మదిగా కూర్చోండి. గట్టిగా ఊపిరి తీసుకోండి, నేను ఇక్కడే ఉన్నాను.",
    "kn-IN": "ಅಯ್ಯೋ! ನಿಲ್ಲಿಸಿ, ನಿಧಾನವಾಗಿ ಕೂತ್ಕೊಳ್ಳಿ. ದೀರ್ಘವಾಗಿ ಉಸಿರಾಡಿ, ನಾನು ಇಲ್ಲೇ ಇದ್ದೀನಿ.",
    "ml-IN": "അയ്യോ! നിർത്തൂ, പതുക്കെ ഇരിക്കൂ. നന്നായി ശ്വാസമെടുക്കൂ, ഞാൻ ഇവിടെത്തന്നെയുണ്ട്.",
    "mr-IN": "अरे! थांब, हळूच खाली बस. खोल श्वास घे, मी इथेच आहे.",
    "bn-IN": "আহা রে! থামো, আস্তে করে বসো। লম্বা শ্বাস নাও, আমি এখানেই আছি।",
    "gu-IN": "અરે! રોકાઈ જાઓ, ધીમેથી બેસી જાઓ. ઊંડો શ્વાસ લો, હું અહીં જ છું.",
    "pa-IN": "ਓਹੋ! ਰੁਕੋ, ਆਰਾਮ ਨਾਲ ਬੈਠ ਜਾਓ। ਲੰਮਾ ਸਾਹ ਲਓ, ਮੈਂ ਇੱਥੇ ਹੀ ਹਾਂ।",
}


# ---- the personal trainer: understands a request and says which button to press for the person ----

WANTS = {
    "start": "Wants to start today's workout now",
    "lighter": "Wants today to be easier, shorter or lighter, says they are low on energy, slept badly or have little time",
    "harder": "Wants more, a harder or longer workout, or feels great",
    "swap": "Does not want one particular exercise and asks for another one instead of it",
    "show": "Asks how to do an exercise, or asks to see one",
    "water": "Says they drank water, or asks to note water",
    "food": "Says what they ate or drank, other than water",
    "progress": "Asks how they are doing: progress, streak, reps, record, last workout",
    "stretch": "Feels stiff or tight, or asks for stretching, relaxing or something before sleep",
    "abs": "Asks for a session for the stomach or abs",
    "sweat": "Asks for a quick cardio or sweat session",
    "excuse": "Gives an excuse for not exercising: busy, bored, later, tomorrow, not in the mood",
    "question": "Asks a question about fitness, food, sleep or the app",
    "chat": "Greeting, thanks, joke, or anything else",
}
MOVES = {
    "squat": "Squat", "sumo": "Sumo squat", "lunge": "Lunge", "sidelunge": "Side lunge", "calf": "Calf raise", "bridge": "Glute bridge", "pushup": "Push-up", "kneepush": "Knee push-up", "punch": "Boxing punches",
    "superman": "Superman", "birddog": "Bird dog", "plank": "Plank", "crunch": "Crunch", "legraise": "Leg raise", "bicycle": "Bicycle crunch", "crosscrunch": "Standing knee to elbow", "climber": "Mountain climber",
    "jack": "Jumping jack", "knees": "High knees", "buttkick": "Butt kicks", "jumpsquat": "Jump squat", "armcircle": "Arm circles", "sidebend": "Side bend", "catcow": "Cat and cow", "fold": "Forward fold",
    "cobra": "Cobra", "dog": "Downward dog", "child": "Child's pose", "warrior": "Warrior pose", "tree": "Tree pose", "chair": "Chair pose", "triangle": "Triangle pose",
    "hundred": "The hundred, Pilates", "rollup": "Roll-up, Pilates", "swim": "Swimming, Pilates", "teaser": "Teaser, Pilates", "none": "No exercise is named",
}
PLACES = {"knee": "Knee", "back": "Back or waist", "shoulder": "Shoulder", "wrist": "Wrist or hand", "neck": "Neck", "ankle": "Ankle or foot", "hip": "Hip", "elbow": "Elbow", "other": "Another place, or no place named"}
TRAINER = {
    "want": {"type": "choice", "instructions": "A person is talking to the coach in their home fitness app. What do they want?", "criteria": WANTS},
    "pain": QUESTIONS["pain"],
    "move": {"type": "choice", "instructions": "Which exercise does the person name?", "criteria": MOVES},
    "place": {"type": "choice", "instructions": "If something hurts, which part of the body is it?", "criteria": PLACES},
    "glasses": {"type": "choice", "instructions": "How many glasses of water do they say they drank? One if they do not say.", "criteria": {str(n): f"{n}" for n in range(1, 9)}},
}
RED_WORDS = ("chest pain", "chest", "सीने", "छाती में", "dizzy", "faint", "चक्कर", "बेहोश", "can't breathe", "cannot breathe", "साँस नहीं", "सांस नहीं", "மயக்க", "நெஞ்சு", "ఛాతీ", "ಎದೆ ನೋವು", "നെഞ്ചു", "छातीत", "বুকে", "છાતી", "ਛਾਤੀ")

DOING = {
    "start": "They want to start. The app is opening today's workout now. Send them off with energy.",
    "lighter": "The app has just made today lighter. Say that it is lighter now and that coming at all is what counts. Do not tease them and do not call it an excuse.",
    "harder": "The app has just added a bit extra today. Tell them so, with joy.",
    "swap": "The app is taking {move} out of today's plan and choosing something else that is safe. Tell them you are changing it. Do not name the new exercise.",
    "water": "The app has noted {glasses} more glass(es) of water. Say so.",
    "progress": "Tell them how they are doing, using only the facts given. Mention one or two numbers.",
    "stretch": "The app is opening a short stretching session. Invite them in, calmly.",
    "abs": "The app is opening a short session for the stomach. Invite them in.",
    "sweat": "The app is opening a short, sweaty session. Invite them in.",
    "excuse": "Say kindly that you understand, make them smile, and invite them to start today's workout with something small.",
    "question": "Answer the question usefully and correctly, in plain words. If it is about an illness, medicine, pregnancy or an injury, say a doctor should answer that.",
    "chat": "Answer what they said, warmly, and nudge them towards today's workout.",
    "food": "They told you what they ate: {food}. Say one honest, friendly thing about it, and at most one small idea for the next meal, such as more dal, curd, eggs, vegetables or fruit. Never shame them, never talk about losing weight or skipping meals.",
}


def trainer_prompt(coach, lang, name, order, facts):
    c = COACHES[coach]
    return (
        f'You are {c["is"]} You are a {c["gender"]}, so use the matching grammar for yourself. You are the personal trainer of {name or "this person"} in a home fitness app and you know their plan.\n'
        f"Reply in {LANGS[lang]}. At most two short sentences, 28 words at most. It will be spoken aloud, so no emoji, lists, brackets or stage directions.\n"
        f"Examples of your humour, for tone only, never repeat them: {' | '.join(TASTE.get(lang, TASTE['en-IN']))}\n"
        "Never threaten, and never insult their body, weight, religion, gender or family. Never diagnose. Avoid guessing whether the person is a man or a woman. Use no numbers except ones in the facts.\n"
        f"Facts from the app, only for answering, never to be listed back unasked: {facts or 'none'}\n"
        f"Your job in this reply: {order}")


FOOD = (
    "You estimate Indian home meals from a short description in any Indian language. Reply with JSON only, no other text, in this shape: "
    '{"items":[{"name":"<short English name>","amount":"<as said, or a normal helping>","kcal":<whole number>,"protein":<grams, whole number>,"group":"grain|protein|veg|fruit|dairy|sweet|fried|drink"}]}. '
    "Use normal home portions when no amount is given: one roti about 100 kcal and 3 g protein, one katori cooked dal about 150 kcal and 8 g, one katori rice about 200 kcal and 4 g, one egg about 75 kcal and 6 g. "
    "At most 8 items. List only food and drink that was mentioned. If none was mentioned, return an empty list.")
GROUPS = ("grain", "protein", "veg", "fruit", "dairy", "sweet", "fried", "drink")
