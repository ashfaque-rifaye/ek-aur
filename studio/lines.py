"""Writes the coach's fixed lines in every language, and bakes the Hindi and English voices.

Hindi and English are written by hand. Sarvam Translate does the other eight, and hand.py corrects what it got wrong. python studio/lines.py [--bake]
"""
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT))
from app import coach, voice
from sarvamai.errors import TooManyRequestsError
from hand import HAND

# {n} and {move} are filled in by the app. m / w: said by Arjun / said by Tara, where Hindi grammar differs.
LINES = {
    "hello": ("Hi! I'm {coach}. I count, you sweat. Excuses are welcome. They just don't work.", {"m": "हाय! मैं अर्जुन। गिनूँगा मैं, पसीना तुम्हारा। बहाने सुन लूँगा, मानूँगा नहीं।", "w": "हाय! मैं तारा। गिनूँगी मैं, पसीना तुम्हारा। बहाने सुन लूँगी, मानूँगी नहीं।"}),
    "frame": ("Step back a little. I want to see you head to toe.", "थोड़ा पीछे जाओ। सिर से पैर तक दिखना चाहिए।"),
    "frame_low": ("Put the phone on the floor, to your side, so I can see all of you.", "फ़ोन को बगल में, ज़मीन पर रखो, ताकि पूरा शरीर दिखे।"),
    "ready": ("Perfect, I can see you. Get ready!", "बढ़िया, दिख रहे हो। तैयार!"),
    "three": ("Three, two, one, go!", "तीन, दो, एक, शुरू!"),
    "half": ("Halfway there. Looking strong!", "आधा हो गया। ज़बरदस्त!"),
    "lasttwo": ("Last two!", "आख़िरी दो!"),
    "more": ("One more!", "एक और!"),
    "setdone": ("Set done! Breathe. Shake it out.", "सेट पूरा! साँस लो। हाथ पैर ढीले छोड़ो।"),
    "resume": ("Rest is over. Back to work!", "रेस्ट ख़त्म। वापस काम पर!"),
    "low": ("Go lower. I saw that.", "थोड़ा और नीचे। मैंने देख लिया।"),
    "knees": ("Push your knees out.", "घुटने बाहर की तरफ़ रखो।"),
    "chest": ("Chest up. Look ahead.", "छाती ऊपर। सामने देखो।"),
    "hips-low": ("Hips up. Make one straight line.", "कमर ऊपर। शरीर एक सीधी लाइन में।"),
    "hips-high": ("Bring your hips down a little.", "कमर थोड़ी नीचे लाओ।"),
    "heart_high": ("Your heart is racing. Slow down and breathe.", "दिल बहुत तेज़ धड़क रहा है। धीरे करो, साँस लो।"),
    "heart_easy": ("Your heart says there is more in you. Faster!", "दिल कह रहा है, अभी और दम है। थोड़ा तेज़!"),
    "heart_wait": ("Your heart is still fast. Rest a little longer.", "दिल अभी भी तेज़ है। थोड़ा और आराम कर लो।"),
    "feet": ("Jump your feet wider.", "पैर और चौड़े खोलो।"),
    "lost": ("Where did you go? Come back into the picture.", "कहाँ गए? कैमरे के सामने आओ।"),
    "quiet": ("Still there? Even one slow one counts.", "वहीं हो ना? धीरे से एक भी चलेगा।"),
    "win": ("That's the whole workout. I'm proud of you. Same time next time!", "पूरा वर्कआउट हो गया। आज दिल जीत लिया। अगली बार फिर मिलते हैं!"),
    "short": ("You showed up, and that counts. We finish it next time.", "आज आए, यही बड़ी बात है। अगली बार पूरा करेंगे।"),
    "comeback": ("Look who's back! We start light today.", "देखो कौन आया! आज हल्के से शुरू करते हैं।"),
    "rest": ("It's your rest day. Go stretch, drink water and brag a little.", "आज रेस्ट का दिन है। थोड़ा स्ट्रेच करो, पानी पियो, और थोड़ी शेख़ी मारो।"),
    # correcting, live
    "legs": ("Straighten your legs a little more.", "पैर थोड़े और सीधे करो।"),
    "heels": ("Keep your heels flat on the floor.", "एड़ी नीचे। वज़न एड़ी पर रखो।"),
    "guard": ("Hands up, guard your face.", "हाथ ऊपर, चेहरे के सामने।"),
    "better": ("Yes! Exactly like that.", "हाँ! बिल्कुल ऐसे ही।"),
    "clean": ("Every single one was clean. Beautiful.", "एक एक रेप साफ़ था। बहुत बढ़िया।"),
    "gentler": ("That one is fighting you. Let's do the gentler version.", "यह वाला भारी पड़ रहा है। चलो, इसका आसान वाला करते हैं।"),
    "angle": ("Turn a little to the side, so I can see your arms.", "थोड़ा तिरछे खड़े हो जाओ, ताकि हाथ साफ़ दिखें।"),
    # a trainer, not only a counter
    "warm": ("Warm up first. Slow and easy.", "पहले वार्म अप। आराम से, धीरे धीरे।"),
    "main": ("You're warm. Now the real work.", "शरीर गरम हो गया। अब असली काम।"),
    "cool": ("Hard part done. Now stretch and let your breath come down.", "मुश्किल हिस्सा ख़त्म। अब स्ट्रेच करो, और साँस को आराम दो।"),
    "hold": ("Hold it there. Breathe slowly.", "यहीं रुको। धीरे धीरे साँस लो।"),
    "howday": ("How is your body today? Tell me the truth.", "आज शरीर कैसा है? सच सच बताना।"),
    "tiredday": ("Then we go light today. Showing up is the hard part.", "तो आज हल्का रखते हैं। आना ही सबसे मुश्किल काम है।"),
    "greatday": ("Lovely. Then you get a little extra.", "वाह! तो आज थोड़ा सा ज़्यादा।"),
    "painask": ("Tell me where it hurts. We'll go around it.", "बताओ कहाँ दर्द है। उसे छोड़कर बाक़ी करेंगे।"),
    "paincare": ("Okay. Let's take care of that first.", "ठीक है। पहले उसका ध्यान रखते हैं।"),
    "paingone": ("Good news! We bring those moves back slowly.", "बढ़िया ख़बर! वो एक्सरसाइज़ अब धीरे धीरे वापस लाएँगे।"),
    "painstill": ("Then that part keeps resting. If it isn't better in a few days, please see a doctor.", "तो उस हिस्से को अभी आराम। कुछ दिन में ठीक न हो, तो डॉक्टर को दिखाना।"),
    "red": ("Stop everything and sit down. This needs a doctor, not a coach. Please get medical help now.", "सब बंद करो और बैठ जाओ। इसके लिए कोच नहीं, डॉक्टर चाहिए। अभी मदद बुलाओ।"),
    "water": ("Noted. Your muscles say thank you.", "लिख लिया। मसल्स की तरफ़ से थैंक यू।"),
    "badge": ("You earned a new badge!", "नया बैज मिला है!"),
}
for k, (en, hi) in {
    "squat": ("Feet shoulder width apart. Sit back as if there is a chair, chest up, and push through your heels.", "पैर कंधे जितने खुले। जैसे कुर्सी पर बैठ रहे हो, वैसे पीछे बैठो। छाती ऊपर, और एड़ी से ज़ोर लगाकर उठो।"),
    "lunge": ("One big step forward. Drop the back knee towards the floor, keep your body tall, and come back. Then the other leg.", "एक बड़ा क़दम आगे। पीछे वाला घुटना ज़मीन की तरफ़ ले जाओ, शरीर सीधा, और वापस। फिर दूसरा पैर।"),
    "pushup": ("Hands under your shoulders, body in one straight line. Lower your chest, then push the floor away.", "हाथ कंधों के नीचे, शरीर एक सीधी लाइन में। छाती नीचे लाओ, फिर ज़मीन को धक्का दो।"),
    "bridge": ("Lie on your back with your knees bent. Lift your hips until your body is straight, squeeze, and lower slowly.", "पीठ के बल लेटो, घुटने मुड़े हुए। कमर उठाओ जब तक शरीर सीधा न हो जाए, रुको, और धीरे से नीचे।"),
    "jack": ("Jump your feet out and swing your arms up, then jump back in. Land softly.", "कूदकर पैर खोलो, हाथ ऊपर, फिर कूदकर वापस। धीरे से उतरना।"),
    "knees": ("Run on the spot and bring each knee up to hip height. Stay light on your feet.", "एक ही जगह दौड़ो, और हर घुटना कमर तक लाओ। पैर हल्के रखो।"),
    "plank": ("Elbows under your shoulders, body in one straight line. Squeeze your stomach and keep breathing.", "कोहनी कंधों के नीचे, शरीर एक सीधी लाइन में। पेट कसकर रखो, और साँस लेते रहो।"),
    "sumo": ("Feet wide, toes turned out. Sit straight down with your chest tall, knees over your toes, and push back up.", "पैर चौड़े, पंजे बाहर की तरफ़। छाती सीधी रखकर नीचे बैठो, घुटने पंजों के ऊपर, और फिर उठो।"),
    "sidelunge": ("Feet very wide. Sit over one foot and keep the other leg straight. Then the other side.", "पैर बहुत चौड़े। एक पैर के ऊपर बैठो, दूसरा पैर सीधा। फिर दूसरी तरफ़।"),
    "calf": ("Rise up on your toes as high as you can, hold for a moment, and come down slowly.", "पंजों पर जितना ऊपर हो सके उठो, एक पल रुको, और धीरे से नीचे।"),
    "kneepush": ("Knees on the floor, body straight from knees to shoulders. Lower your chest, then push the floor away.", "घुटने ज़मीन पर, घुटनों से कंधों तक शरीर सीधा। छाती नीचे लाओ, फिर ज़मीन को धक्का दो।"),
    "punch": ("Stand a little sideways, fists by your chin. Punch straight ahead, one hand and then the other.", "थोड़ा तिरछे खड़े हो, मुट्ठियाँ ठुड्डी के पास। सीधा पंच मारो, एक हाथ, फिर दूसरा।"),
    "superman": ("Lie on your stomach with your arms ahead. Lift your arms, chest and legs together, then come down softly.", "पेट के बल लेटो, हाथ आगे। हाथ, छाती और पैर एक साथ उठाओ, फिर आराम से नीचे।"),
    "birddog": ("On your hands and knees, stretch one arm forward and the opposite leg back. Come back and switch.", "हाथों और घुटनों पर आओ। एक हाथ आगे, और उल्टा पैर पीछे सीधा करो। वापस, फिर दूसरी तरफ़।"),
    "crunch": ("Lie down with your knees bent and hands behind your head. Curl your shoulders up. Don't pull your neck.", "लेटो, घुटने मुड़े, हाथ सिर के पीछे। कंधे ऊपर उठाओ। गर्दन मत खींचना।"),
    "legraise": ("Lie flat with your legs straight. Lift them up to the ceiling and lower them slowly. Keep your back on the floor.", "सीधे लेटो, पैर सीधे। पैर छत की तरफ़ उठाओ और धीरे से नीचे लाओ। पीठ ज़मीन पर रहे।"),
    "bicycle": ("Hands behind your head, shoulders up. Bring one knee in while the other leg goes long, and turn towards the knee.", "हाथ सिर के पीछे, कंधे ऊपर। एक घुटना अंदर, दूसरा पैर सीधा, और घुटने की तरफ़ मुड़ो।"),
    "crosscrunch": ("Hands behind your head. Lift one knee and bring the opposite elbow towards it. Then switch.", "हाथ सिर के पीछे। एक घुटना उठाओ और उल्टी कोहनी उसकी तरफ़ लाओ। फिर दूसरी तरफ़।"),
    "climber": ("Start like a push-up. Drive one knee towards your chest, then the other, as if you are running.", "पुश अप की पोज़िशन में आओ। एक घुटना छाती की तरफ़, फिर दूसरा, जैसे दौड़ रहे हो।"),
    "buttkick": ("Run on the spot and kick your heels up towards your seat. Keep your knees pointing down.", "एक ही जगह दौड़ो और एड़ी पीछे कमर की तरफ़ मारो। घुटने नीचे की ओर रहें।"),
    "jumpsquat": ("Squat down, then jump up tall. Land softly, straight into the next one.", "स्क्वाट में बैठो, फिर ऊपर कूदो। आराम से उतरो, और सीधे अगला।"),
    "armcircle": ("Arms straight. Draw the biggest circles you can, slowly.", "हाथ सीधे। जितने बड़े हो सकें, उतने बड़े गोले बनाओ, धीरे धीरे।"),
    "sidebend": ("One arm over your head, and lean to the side. Feel the stretch along your ribs. Then switch.", "एक हाथ सिर के ऊपर, और बगल में झुको। पसलियों में खिंचाव महसूस करो। फिर दूसरी तरफ़।"),
    "catcow": ("On your hands and knees. Look up and let your belly drop, then round your back like a cat.", "हाथों और घुटनों पर। ऊपर देखो और पेट नीचे छोड़ो, फिर बिल्ली की तरह पीठ गोल करो।"),
    "fold": ("Fold forward from your hips and let your head and arms hang. Bend your knees a little if you need to.", "कमर से आगे झुको, सिर और हाथ ढीले छोड़ दो। ज़रूरत हो तो घुटने थोड़े मोड़ लो।"),
    "cobra": ("Lie on your stomach, hands beside your chest. Lift your chest gently and look ahead.", "पेट के बल लेटो, हाथ छाती के पास। धीरे से छाती उठाओ और सामने देखो।"),
    "dog": ("From your hands and knees, lift your hips high and press your heels towards the floor.", "हाथों और घुटनों से, कमर को ऊपर उठाओ और एड़ियाँ ज़मीन की तरफ़ दबाओ।"),
    "child": ("Sit back on your heels, stretch your arms forward, and rest your forehead on the floor.", "एड़ियों पर बैठो, हाथ आगे फैलाओ, और माथा ज़मीन पर टिका दो।"),
    "warrior": ("Step your feet very wide. Bend the front knee, stretch your arms out like wings, and look past your front hand.", "पैर बहुत चौड़े। आगे वाला घुटना मोड़ो, दोनों हाथ पंखों की तरह फैलाओ, और आगे वाले हाथ के पार देखो।"),
    "tree": ("Stand on one leg. Put the other foot on your inner leg, join your palms overhead, and look at one spot.", "एक पैर पर खड़े हो। दूसरा पंजा अंदर की तरफ़ टिकाओ, हथेलियाँ सिर के ऊपर जोड़ो, और एक ही जगह देखते रहो।"),
    "chair": ("Sit back as if a chair is waiting. Stay there, and reach your arms up beside your ears.", "जैसे पीछे कुर्सी रखी है, वैसे बैठो। वहीं रुको, और हाथ कानों के पास ऊपर उठाओ।"),
    "triangle": ("Feet wide, legs straight. Reach to the side, bring one hand to your shin, and send the other one up to the ceiling.", "पैर चौड़े और सीधे। बगल में झुको, एक हाथ पिंडली पर, और दूसरा सीधा छत की तरफ़।"),
    "hundred": ("Lie on your back. Lift your head, shoulders and both legs, and pump your long arms in tiny beats.", "पीठ के बल लेटो। सिर, कंधे और दोनों पैर उठाओ, और सीधे हाथों से छोटी छोटी थपकी देते रहो।"),
    "rollup": ("Lie flat, arms over your head. Peel your back off the floor slowly, reach for your toes, and roll back down.", "सीधे लेटो, हाथ सिर के ऊपर। धीरे धीरे पीठ ज़मीन से उठाओ, पंजों तक पहुँचो, और उतने ही आराम से वापस।"),
    "swim": ("On your stomach, arms and legs lifted. Raise one arm with the opposite leg, and keep switching, as if you're swimming.", "पेट के बल, हाथ और पैर उठे हुए। एक हाथ और उल्टा पैर ऊपर, फिर बदलो, जैसे पानी में तैर रहे हो।"),
    "teaser": ("Lie flat. Lift your legs and your back together into a V, and reach for your feet.", "सीधे लेटो। पैर और पीठ एक साथ उठाकर अंग्रेज़ी का वी बनाओ, और हाथ पंजों की तरफ़।"),
    "star": ("Crouch down small, then jump up wide like a star. Land softly.", "छोटे होकर नीचे बैठो, फिर तारे की तरह फैलकर ऊपर कूदो। आराम से उतरो।"),
    "frog": ("Squat low with your hands on the floor, hop up high, and land softly.", "नीचे बैठो, हाथ ज़मीन पर, ऊपर उछलो, और आराम से उतरो।"),
}.items():
    LINES["how_" + k] = (en, hi)
LINES |= {
    "arms": ("Lift your arms up.", "हाथ ऊपर उठाओ।"),
    # something hurts: ask, then something gentler, then help. Changing the plan comes last
    "painfeel": ("I'm sorry it hurts. Tell me, how does it feel?", "ओह, दर्द हो रहा है। बताओ, कैसा लग रहा है?"),
    "painkind": ("Then we'll be kind to it. Try these instead, slowly. They don't load it.", "तो उसका ध्यान रखेंगे। इसकी जगह ये करके देखो, आराम से। इनमें उस पर ज़ोर नहीं पड़ता।"),
    "painhelp": ("Let's get you some help. Pick a time, and we'll look at it again.", "चलो, मदद लेते हैं। एक समय चुन लो, फिर से देखेंगे।"),
    # Kids mode: short, warm, and never a correction
    "kid_hello": ("Hello, little champion! Today we play animals. If anything hurts, stop and tell a grown-up.", "हैलो, छोटे चैंपियन! आज हम जानवर बनेंगे। कुछ भी दुखे, तो रुक जाना और बड़ों को बताना।"),
    "kid_yay": ("Wow! You got a star!", "अरे वाह! एक तारा तुम्हारा!"),
    "kid_win": ("You were amazing! Count your stars, and drink some water.", "कमाल कर दिया! अपने तारे गिनो, और थोड़ा पानी पियो।"),
    "kid_frog": ("Be a frog! Hands on the floor, and hop!", "मेंढक बनो! हाथ ज़मीन पर, और उछलो!"),
    "kid_star": ("Be a star! Get small, then jump up big and wide!", "तारा बनो! पहले छोटे हो जाओ, फिर बड़े होकर ऊपर कूदो!"),
    "kid_armcircle": ("Be a butterfly! Big, slow wings.", "तितली बनो! बड़े बड़े पंख, धीरे धीरे।"),
    "kid_tree": ("Be a flamingo! Stand on one leg and don't wobble.", "सारस बनो! एक पैर पर खड़े हो जाओ, हिलना मत।"),
    "kid_knees": ("Be a horse! Lift your knees up high, and gallop!", "घोड़ा बनो! घुटने ऊपर ऊपर, टगडग टगडग!"),
    "kid_catcow": ("Be a cat! Make your back round, then look up at the sky.", "बिल्ली बनो! पीठ गोल करो, फिर ऊपर आसमान देखो।"),
    "kid_cobra": ("Be a snake! Lie on your tummy and lift your head. Hisss!", "साँप बनो! पेट के बल लेटो, और सिर उठाओ। फुस्स!"),
    "kid_dog": ("Be a puppy, stretching after a nap! Hands and feet down, bottom up.", "पपी बनो, जो अभी सोकर उठा है! हाथ पैर ज़मीन पर, कमर ऊपर।"),
    "kid_child": ("Be a turtle! Fold up small and hide in your shell.", "कछुआ बनो! छोटे होकर अपने खोल में छिप जाओ।"),
    "kid_superman": ("Be a superhero! Lie on your tummy, arms in front, and fly!", "सुपरहीरो बनो! पेट के बल लेटो, हाथ आगे, और उड़ो!"),
}


# the taps on the front page
HOME = [("मेरी डायरी में कल नाम का कोई दिन नहीं है। चलो, नीचे!", "arjun", "hi-IN"), ("हीरो बच जाएगा। तुम बस तीन और करो।", "tara", "hi-IN"), (coach.STOP["hi-IN"], "tara", "hi-IN")]


# Gym shorthand translates badly ("Chest up" came back as "sleep on your chest"), so the other eight languages start from full, plain sentences.
PLAIN = {
    "chest": "Lift your chest and look straight ahead.", "hips-low": "Lift your hips higher. Keep your body in one straight line.", "low": "Go down a little more.", "feet": "Open your feet wider when you jump.",
    "heels": "Keep your heels flat on the floor.", "knees": "Keep your knees apart, over your toes.", "legs": "Make your legs a little straighter.", "guard": "Raise your hands and protect your face.",
    "better": "Yes! That is exactly right.", "clean": "You did every one of them correctly. Very good.", "gentler": "This exercise is a bit too hard today. Let us do an easier one.",
    "warm": "First we warm up the body. Do it slowly.", "main": "Your body is warm now. Now the real exercise begins.", "cool": "The hard part is over. Now stretch your body and breathe slowly.", "hold": "Stay in this position. Breathe slowly.",
    "tiredday": "Then we will do less today. You came, and that is the hardest part.", "greatday": "Very good! Then we will do a little more today.", "painask": "Tell me where it hurts. We will leave that part and do the rest.",
    "painstill": "Then that part must rest more. If it is not better in a few days, please see a doctor.", "paingone": "Very good news! We will bring those exercises back slowly.", "water": "I wrote it down. Your muscles say thank you.",
}


def line(key, lang, who):
    en, hi = LINES[key]
    if lang not in ("hi-IN", "en-IN"): en = PLAIN.get(key, en)
    en = en.replace("{coach}", coach.COACHES[who]["name"])
    if lang == "en-IN": return en
    if lang == "hi-IN": return hi[{"arjun": "m", "tara": "w"}[who]] if isinstance(hi, dict) else hi
    r = voice.client().text.translate(input=en, source_language_code="en-IN", target_language_code=lang, model="mayura:v1", mode="modern-colloquial",
                                      speaker_gender="Male" if who == "arjun" else "Female")
    return voice.tidy(r.translated_text)


def patient(fn, *a):
    for wait in (0, 4, 8, 16, 30, 30):
        time.sleep(wait)
        try: return fn(*a)
        except TooManyRequestsError: pass
    raise SystemExit("Sarvam is limiting requests. Run this again in a few minutes.")


def main():
    out = ROOT / "app/static/lines.json"
    old = json.loads(out.read_text(encoding="utf8")) if out.exists() else {}
    save = lambda: out.write_text(json.dumps(old, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    def put(l, k):
        for w in coach.COACHES:
            mine = old.setdefault(l, {}).setdefault(w, {})
            if k in HAND.get(l, {}): mine[k] = HAND[l][k]; continue
            if k in mine and l not in ("hi-IN", "en-IN"): continue
            # only the greeting names the coach, so every other line is translated once
            mine[k] = old[l]["arjun"][k] if w == "tara" and k != "hello" and l not in ("hi-IN", "en-IN") else patient(line, k, l, w)
    for l in ("hi-IN", "en-IN"):
        for k in LINES: put(l, k)
    save()
    with ThreadPoolExecutor(2) as ex: list(ex.map(lambda x: put(*x), [(l, k) for l in coach.LANGS for k in LINES if l not in ("hi-IN", "en-IN")]))
    save(); print("lines", sum(len(v) for x in old.values() for v in x.values()), flush=True)
    if "--bake" in sys.argv:
        voice.BAKED.mkdir(exist_ok=True)
        jobs = [(t, w, l) for l in ("hi-IN", "en-IN") for w in coach.COACHES for t in [*old[l][w].values(), *map(str, range(1, 31)), coach.STOP[l]]] + HOME
        jobs = [j for j in jobs if not (voice.BAKED / voice.file_for(*j)).exists()]
        def bake(j): (voice.BAKED / voice.file_for(*j)).write_bytes(patient(voice.speak, *j))
        with ThreadPoolExecutor(3) as ex: list(ex.map(bake, jobs))
        print("baked", len(jobs))


if __name__ == "__main__": main()
