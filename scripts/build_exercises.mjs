// Regenerates src/data/exercises.json from a local clone of yuhonas/free-exercise-db.
// Usage: node scripts/build_exercises.mjs path/to/free-exercise-db/dist/exercises.json
import { readFileSync, writeFileSync } from 'node:fs'

const source = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const byId = new Map(source.map((e) => [e.id, e]))

// id | pattern | flex-friendly | reps | setup cue | safety cue
const BREATHE = 'Exhale as you push or lift, inhale as you lower.'
const SPINE = 'Keep a neutral spine. Stop if you feel sharp pain.'
const PICKS = [
  ['Bodyweight_Squat', 'squat', 1, '10 reps', 'Feet shoulder-width, toes slightly out. A chair behind you makes a good depth target.', SPINE],
  ['Chair_Squat', 'squat', 0, '10 reps', 'This is a guided machine: set the pads at shoulder height before you unrack.', SPINE],
  ['Dumbbell_Squat', 'squat', 0, '10 reps', 'Start light. Hold one dumbbell in each hand by your sides.', SPINE],
  ['Plie_Dumbbell_Squat', 'squat', 0, '10 reps', 'Wide stance, toes out, one dumbbell held between your legs.', SPINE],
  ['Leg_Press', 'squat', 0, '10 reps', 'Set the seat so your knees start near 90 degrees. Know where the safety catches are.', 'Keep hips on the pad and do not lock your knees hard.'],
  ['Bodyweight_Walking_Lunge', 'squat', 0, '8 each leg', 'Clear a few metres of floor. Hands on hips or a wall for balance.', SPINE],
  ['Dumbbell_Lunges', 'squat', 0, '8 each leg', 'Pick a weight you could hold for 30 seconds easily.', SPINE],
  ['Split_Squat_with_Dumbbells', 'squat', 0, '8 each leg', 'Take a long split stance before picking up the weights.', SPINE],
  ['Butt_Lift_Bridge', 'hinge', 1, '12 reps', 'Lie on your back, knees bent, heels close to your hips.', 'Lift with your glutes, not your lower back.'],
  ['Single_Leg_Glute_Bridge', 'hinge', 0, '8 each leg', 'Same setup as a glute bridge, with one foot lifted.', 'Keep hips level. Drop to two legs if your back takes over.'],
  ['Stiff-Legged_Dumbbell_Deadlift', 'hinge', 0, '10 reps', 'Soft knees. Slide the weights down your thighs as your hips go back.', SPINE],
  ['Pull_Through', 'hinge', 0, '12 reps', 'Set the cable pulley at the lowest point and attach the rope.', SPINE],
  ['Lying_Leg_Curls', 'hinge', 0, '12 reps', 'Line your knees up with the machine pivot; pad sits above your heels.', 'Move slowly and keep hips down.'],
  ['Glute_Kickback', 'hinge', 1, '10 each leg', 'On hands and knees, hands under shoulders.', 'Keep your lower back still.'],
  ['Incline_Push-Up', 'push', 1, '8 reps', 'Hands on a sturdy table, desk or bench. Higher is easier.', BREATHE],
  ['Pushups', 'push', 0, '8 reps', 'Hands a bit wider than shoulders. Knees down is a fair option.', 'Body in one line. ' + BREATHE],
  ['Bench_Dips', 'push', 0, '8 reps', 'Use a bench that will not slide. Bend your knees to make it easier.', 'Stop before your shoulders feel pinched.'],
  ['Dumbbell_Bench_Press', 'push', 0, '10 reps', 'Sit, rest the weights on your thighs, then lie back with them.', 'Start light. ' + BREATHE],
  ['Machine_Bench_Press', 'push', 0, '10 reps', 'Set the seat so the handles line up with mid-chest, then set the pin low.', BREATHE],
  ['Leverage_Chest_Press', 'push', 0, '10 reps', 'Set the seat so handles are at chest height before loading plates.', BREATHE],
  ['Butterfly', 'push', 0, '12 reps', 'Seat height puts your hands level with your chest.', 'Do not let the arms pull your shoulders back hard.'],
  ['Seated_Dumbbell_Press', 'push', 0, '10 reps', 'Sit with back support. Start at shoulder height.', 'Do not arch your lower back.'],
  ['Standing_Dumbbell_Press', 'push', 0, '10 reps', 'Stand tall, ribs down, weights at shoulders.', SPINE],
  ['Side_Lateral_Raise', 'push', 0, '12 reps', 'Very light weights. Raise to shoulder height only.', 'Control the way down.'],
  ['Triceps_Pushdown', 'push', 0, '12 reps', 'Pulley at the top. Elbows stay pinned to your sides.', BREATHE],
  ['Machine_Shoulder_Military_Press', 'push', 0, '10 reps', 'Handles start at shoulder height. Set the pin low first.', BREATHE],
  ['Superman', 'pull', 1, '8 reps', 'Lie face down on a mat, arms forward.', 'Lift only a little. Stop if your lower back pinches.'],
  ['Bent_Over_Two-Dumbbell_Row', 'pull', 0, '10 reps', 'Hinge at the hips, chest at about 45 degrees.', SPINE],
  ['One-Arm_Dumbbell_Row', 'pull', 0, '10 each arm', 'One hand and knee on a bench, back flat.', SPINE],
  ['Reverse_Flyes', 'pull', 0, '12 reps', 'Very light weights, chest down, arms open like wings.', 'No swinging.'],
  ['Seated_Cable_Rows', 'pull', 0, '10 reps', 'Sit, feet on the plates, knees soft. Pick the pin before you grab the handle.', SPINE],
  ['Wide-Grip_Lat_Pulldown', 'pull', 0, '10 reps', 'Set the thigh pad snug first, then the weight pin.', 'Pull to your upper chest, never behind the neck.'],
  ['Leverage_Iso_Row', 'pull', 0, '10 reps', 'Chest against the pad, seat set so handles are at rib height.', BREATHE],
  ['Dumbbell_Bicep_Curl', 'pull', 0, '12 reps', 'Elbows by your ribs, palms forward.', 'Do not swing your back.'],
  ['Hammer_Curls', 'pull', 0, '12 reps', 'Palms face each other the whole way.', 'Do not swing your back.'],
  ['Plank', 'core', 1, '20 sec', 'Forearms down, elbows under shoulders. Knees down is fine.', 'Breathe steadily. Do not hold your breath.'],
  ['Dead_Bug', 'core', 1, '8 each side', 'Lie on your back, arms up, knees at 90 degrees.', 'Keep your lower back gently on the floor.'],
  ['Side_Bridge', 'core', 1, '15 sec each', 'Elbow under shoulder. Bend the bottom knee for support.', 'Stop if your shoulder complains.'],
  ['Crunches', 'core', 1, '12 reps', 'Knees bent, hands light behind your head.', 'Do not pull on your neck.'],
  ['Reverse_Crunch', 'core', 0, '10 reps', 'Lie flat, knees bent, hands by your sides.', 'Small controlled lift, no swinging.'],
  ['Pallof_Press', 'core', 0, '10 each side', 'Cable at chest height; stand side-on with feet wide.', 'Resist the twist and breathe.'],
  ['Jumping_Jacks', 'cardio', 1, '30 sec', 'Low-impact option: step one foot out at a time.', 'Land softly.'],
  ['High_Knees', 'cardio', 0, '30 sec', 'March instead of run to keep it quiet in a hostel room.', 'Land softly.'],
  ['Walking_Treadmill', 'cardio', 1, '3 min', 'Stand on the side rails, clip the safety key on, press Quick Start, then step on.', 'Hold the rail only to get your balance.'],
  ['Recumbent_Bike', 'cardio', 0, '3 min', 'Seat distance: knee slightly bent at the far point of the pedal.', 'Start at the lowest resistance.'],
  ['Walking_Outdoor', 'cardio', 1, '5 min', 'Comfortable shoes. A corridor or terrace works.', 'Easy pace where you can still talk.'],
  ['Shadow_Boxing', 'cardio', 1, '45 sec', 'Feet staggered, hands up. Punch the air at your own pace.', 'Do not snap your elbows straight.'],
  ['Arm_Circles', 'mobility', 1, '30 sec', 'Stand tall, start with small circles.', 'Keep it pain-free.'],
  ['Cat_Stretch', 'mobility', 1, '6 slow reps', 'Hands and knees. Round, then gently arch.', 'Move with your breath.'],
  ['Childs_Pose', 'mobility', 1, '30 sec', 'Knees wide, hips toward heels, arms forward.', 'Skip if your knees dislike it.'],
  ['Inchworm', 'mobility', 1, '5 reps', 'Walk hands out from a toe touch, then walk back.', 'Bend your knees as much as you like.'],
  ['Standing_Hip_Circles', 'mobility', 1, '30 sec', 'Hands on hips or a wall.', 'Small circles first.'],
]

const out = PICKS.map(([id, pattern, flex, reps, setupCue, safetyCue]) => {
  const e = byId.get(id)
  if (!e) throw new Error('Missing exercise id: ' + id)
  return {
    id,
    name: e.name,
    pattern,
    force: e.force ?? 'static',
    level: e.level,
    mechanic: e.mechanic ?? 'compound',
    equipment: e.equipment ?? 'body only',
    primaryMuscles: e.primaryMuscles,
    secondaryMuscles: e.secondaryMuscles,
    instructions: e.instructions,
    setupCue,
    safetyCue,
    defaultSets: pattern === 'mobility' ? 1 : pattern === 'cardio' ? 2 : 3,
    defaultRepsOrSec: reps,
    imageUrl: e.images[0]
      ? `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/${e.images[0]}`
      : null,
    isFlexEligible: flex === 1,
  }
})

writeFileSync('src/data/exercises.json', JSON.stringify(out, null, 1))
console.log('wrote', out.length, 'exercises')
