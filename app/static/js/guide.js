// What the coach knows about each move: how to do it, what usually goes wrong, and which way to face.
export const STEPS = {
  squat: ["Stand with your feet as wide as your shoulders.", "Sit back as if there's a chair behind you. Chest up.", "Stop when your thighs are level, then push up through your heels."],
  sumo: ["Feet wide, toes turned out.", "Sit straight down with your chest tall, knees over your toes.", "Push the floor apart to stand up."],
  lunge: ["Hands on your hips. Take one big step forward.", "Drop your back knee until it almost touches the floor.", "Push back to standing, then switch legs."],
  sidelunge: ["Stand with your feet very wide.", "Sit over one foot and keep the other leg straight.", "Push back to the middle, then go the other way."],
  calf: ["Stand tall. Hold a wall if you wobble.", "Rise onto your toes as high as you can.", "Hold for a second, then lower slowly."],
  pushup: ["Hands under your shoulders, body in one straight line.", "Bend your elbows and lower your chest close to the floor.", "Push the floor away."],
  kneepush: ["Knees on something soft, body straight from knees to shoulders.", "Lower your chest between your hands.", "Push the floor away without lifting your hips first."],
  punch: ["Stand a little sideways, one foot ahead, fists by your chin.", "Punch straight ahead and turn your shoulder into it.", "Pull it back fast, then throw the other."],
  bridge: ["Lie on your back, knees bent, feet flat.", "Lift your hips until shoulders, hips and knees make a line.", "Squeeze for a second, then lower slowly."],
  superman: ["Lie on your stomach, arms stretched ahead.", "Lift your arms, chest and legs together, just a little.", "Hold for a second, then come down softly."],
  birddog: ["Get on your hands and knees, back flat.", "Stretch one arm forward and the opposite leg back.", "Bring them in slowly, then switch."],
  plank: ["Elbows under your shoulders, toes on the floor.", "Make one straight line from head to heels.", "Squeeze your stomach. Breathe. Don't let your hips drop."],
  crunch: ["Lie down, knees bent, hands behind your head.", "Curl your shoulders off the floor and breathe out.", "Lower slowly. Your lower back stays down."],
  legraise: ["Lie flat with your hands beside you.", "Lift both legs towards the ceiling, as straight as you can.", "Lower them slowly. Stop before your back lifts."],
  bicycle: ["Lie down, hands behind your head, shoulders up.", "Bring one knee in and stretch the other leg long.", "Turn your chest to the knee that's in, then switch."],
  crosscrunch: ["Stand tall, hands behind your head.", "Lift one knee and bring the opposite elbow towards it.", "Stand tall again, then switch."],
  climber: ["Start at the top of a push-up.", "Drive one knee towards your chest.", "Switch legs quickly, as if you're running. Hips stay low."],
  jack: ["Stand tall with your arms by your sides.", "Jump your feet out and swing your arms up.", "Jump back in. Land softly, knees a little bent."],
  knees: ["Stand tall and pull your stomach in.", "Run on the spot, bringing each knee to hip height.", "Stay on the front of your feet and keep breathing."],
  buttkick: ["Stand tall, arms ready to run.", "Run on the spot and kick your heels up behind you.", "Knees point at the floor the whole time."],
  jumpsquat: ["Sit into a squat, chest up.", "Jump up tall and swing your arms back.", "Land softly on bent knees and go straight into the next."],
  armcircle: ["Stand tall, arms straight.", "Draw the biggest circles you can.", "Go slowly. After half of them, change direction."],
  sidebend: ["Feet a bit wider than your hips.", "Reach one arm over your head and lean to the side.", "Come up slowly, then the other side. Don't lean forward."],
  catcow: ["Get on your hands and knees.", "Look up and let your stomach drop.", "Then round your back like a cat and tuck your chin."],
  fold: ["Stand with your feet close together.", "Fold from your hips and let your head hang.", "Bend your knees if the backs of your legs complain."],
  cobra: ["Lie on your stomach, hands beside your chest.", "Lift your chest gently and look ahead.", "Keep your shoulders away from your ears."],
  dog: ["Start on your hands and knees.", "Lift your hips high and straighten your legs as far as they go.", "Press your heels towards the floor and breathe."],
  child: ["Kneel and sit back on your heels.", "Stretch your arms forward along the floor.", "Rest your forehead down and breathe slowly."],
};
// [what goes wrong, what to do about it]
export const WRONG = {
  squat: ["Knees caving in", "Push them out, over your toes."], sumo: ["Knees falling inwards", "Point them where your toes point."], lunge: ["Leaning forward", "Keep your chest over your hips."], sidelunge: ["The straight leg bends too", "Go less deep and keep it long."], calf: ["Bouncing", "Slow down. Count two up, two down."],
  pushup: ["Hips sagging", "Squeeze your stomach and seat."], kneepush: ["Seat in the air", "Bring your hips forward, one line from knees to head."], punch: ["Hands dropping", "The hand that isn't punching guards your chin."], bridge: ["Pushing from the toes", "Press through your heels."], superman: ["Throwing the head back", "Look at the floor. Your neck stays long."],
  birddog: ["Hips tipping sideways", "Imagine a glass of water on your back."], plank: ["Holding your breath", "Breathe out slowly through your mouth."], crunch: ["Pulling the neck", "Elbows wide. Your stomach does the lifting."], legraise: ["The back lifting off the floor", "Lower your legs less far."], bicycle: ["Rushing", "Slower is harder, and better."], crosscrunch: ["Folding down to the knee", "Lift the knee up to you instead."],
  climber: ["Hips climbing up", "Keep them level with your shoulders."], jack: ["Landing on flat feet", "Land on your toes, softly."], knees: ["Leaning back", "Stay tall and lift from the stomach."], buttkick: ["Knees swinging forward", "Keep your thighs still."], jumpsquat: ["Landing with straight legs", "Bend your knees as you land."],
  armcircle: ["Shrugged shoulders", "Drop them away from your ears."], sidebend: ["Leaning forward", "Stay flat, as if between two walls."], catcow: ["Moving only the neck", "Start from your hips."], fold: ["Rounding to reach the floor", "Bend your knees. The floor can wait."], cobra: ["Pushing up too high", "Your hips stay on the floor."], dog: ["Weight in the wrists", "Push the floor away and lift your hips."], child: ["Knees that complain", "Put a cushion under your seat."],
};
export const PICTURED = new Set(["squat", "lunge", "pushup"]); // these have a drawing of the mistake
export const FACE = { side: "Stand side-on to the phone.", angle: "Turn a little to the side.", front: "Face the phone.", floor: "Phone on the floor, by your side." };
export const facing = (id, lying) => (lying ? FACE.floor : ["jack", "sidelunge", "sidebend", "crosscrunch", "sumo", "armcircle", "knees", "buttkick"].includes(id) ? FACE.front : id === "fold" ? FACE.side : FACE.angle);
// short words for the big correction on the screen
export const FIX = { knees: "Knees out", chest: "Chest up", "hips-low": "Hips up", "hips-high": "Hips down", feet: "Feet wider", low: "Lower", legs: "Legs straighter", guard: "Hands up", heels: "Heels down" };
export const FIXED = { knees: "pushing your knees out", chest: "keeping your chest up", "hips-low": "keeping your hips up", "hips-high": "keeping your hips down", feet: "jumping wider", low: "going lower", legs: "straightening your legs", guard: "keeping your hands up", heels: "keeping your heels down" };
