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
        "is": "Arjun, a charming, upbeat fitness coach in his late twenties. Playful, cocky in a sweet way, strict about finishing the set.",
    },
    "tara": {
        "name": "Tara", "gender": "woman", "voice": "ritu_hi_conversation", "voice_en": "simran_en_conversation", "pace": 1.05,
        "is": "Tara, a bright, witty fitness coach in her late twenties. Warm, quick and dry, impossible to fool with an excuse.",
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
        # first excuse: no mercy. second: a smaller promise. third: rest.
        if excuses == 0:
            return {"do": "push", "more": left}
        if excuses == 1:
            return {"do": "deal", "more": min(left, 3)}
        return {"do": "rest", "more": 0}
    return {"do": "go", "more": left}


ORDERS = {
    "push": "Do not accept the excuse. Tease them about it, then tell them to keep going.",
    "deal": "Strike a deal: only {more} more, then rest.",
    "rest": "They have tried honestly. Praise them and tell them to rest now.",
    "last": "Ask for just {more} more before they stop.",
    "end": "Accept it with good grace, praise what they did, and say you will see them tomorrow.",
    "go": "Answer in a few words and get them moving again.",
}


# The kind of comeback we want: takes the person's own words and turns them around in one breath.
TASTE = {
    "hi-IN": ["कल से पक्का → कल तो रोज़ आता है, तुम कब आओगे? चलो, नीचे!", "थक गया → थके हो, टूटे नहीं। साँस लो और चलो!", "मीटिंग है → मीटिंग में बैठना ही तो है। यहाँ भी बैठो, बस कुर्सी के बिना!", "मन नहीं है → मन को बाद में मना लेंगे, अभी पैरों से काम है।"],
    "en-IN": ["From tomorrow → Tomorrow comes every day. When are you coming? Down you go!", "I'm tired → Tired, not broken. Breathe, and go!", "I have a meeting → Meetings are just sitting. So sit, minus the chair!", "I don't feel like it → I didn't ask your feelings, I asked your legs."],
}


def prompt(coach, lang, name, move, done, target, order, past, chatting=False):
    c = COACHES[coach]
    old = f' Earlier excuses from their diary, only mention one if it makes a really good joke: {"; ".join(past[-3:])}.' if past else ""
    now = f"They are doing {move}: {done} of {target} done." if move else "They are not exercising right now."
    who = f"The person's name is {name}." if name else "You do not know their name."
    return (
        f'You are {c["is"]} You are a {c["gender"]}, so use the matching grammar for yourself. You coach a beginner at home by voice. {who} {now}{old}\n'
        f'Reply in {LANGS[lang]}. {"At most two short sentences, 25 words at most" if chatting else "One short sentence of 6 to 12 words, because they are out of breath"}. It will be spoken aloud, so no emoji, lists, brackets or stage directions.\n'
        f"Examples of your humour, for tone only, never repeat them: {' | '.join(TASTE.get(lang, TASTE['en-IN']))}\n"
        "Pick up one thing they actually said and turn it around in a short, punchy, natural line a friend would say. Plain words, one idea, no comparisons with a list of things. "
        "Never threaten, and never insult their body, weight, religion, gender or family. Never mention doctors, medicine or diets unless they ask about health; then say you are only a coach and a doctor can help. "
        "Do not state any number except one given to you. Avoid guessing whether the person is a man or a woman.\n"
        f"Your job in this reply: {order}")


STOP = {
    "hi-IN": "रुको, बस! दर्द में कोई exercise नहीं। आराम से बैठ जाओ। दर्द बना रहे, तो डॉक्टर को दिखाना।",
    "en-IN": "Stop right there. No exercise through pain. Sit down and rest. If it stays, please see a doctor.",
    "ta-IN": "நிறுத்து! வலியோட exercise வேண்டாம். உட்கார்ந்து ஓய்வு எடு. வலி இருந்தா doctor-ஐ பாரு.",
    "te-IN": "ఆగు! నొప్పితో exercise వద్దు. కూర్చుని విశ్రాంతి తీసుకో. నొప్పి తగ్గకపోతే doctor ని కలువు.",
    "kn-IN": "ನಿಲ್ಲಿಸು! ನೋವಿನಲ್ಲಿ exercise ಬೇಡ. ಕೂತು ವಿಶ್ರಾಂತಿ ತಗೋ. ನೋವು ಹೋಗದಿದ್ದರೆ doctor ಹತ್ತಿರ ಹೋಗು.",
    "ml-IN": "നിർത്ത്! വേദനയോടെ exercise വേണ്ട. ഇരുന്ന് വിശ്രമിക്ക്. വേദന മാറിയില്ലെങ്കിൽ doctor-നെ കാണണം.",
    "mr-IN": "थांब! दुखत असताना exercise नको. बसून आराम कर. दुखणं राहिलं, तर डॉक्टरांना दाखव.",
    "bn-IN": "থামো! ব্যথা নিয়ে exercise নয়। বসে বিশ্রাম নাও। ব্যথা না কমলে ডাক্তার দেখিও।",
    "gu-IN": "રોકાઈ જા! દુખાવામાં exercise નહીં. બેસીને આરામ કર. દુખાવો રહે, તો ડૉક્ટરને બતાવજે.",
    "pa-IN": "ਰੁਕ ਜਾ! ਦਰਦ ਵਿੱਚ exercise ਨਹੀਂ। ਬੈਠ ਕੇ ਆਰਾਮ ਕਰ। ਦਰਦ ਰਹੇ, ਤਾਂ ਡਾਕਟਰ ਨੂੰ ਦਿਖਾਈਂ।",
}
