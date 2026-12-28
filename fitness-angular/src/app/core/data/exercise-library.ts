/**
 * The exercises a plan can contain. Both the built-in planner and Claude pick
 * from this list, so every id here must also be in the catalogue. People can swap in any other exercise.
 */
export type Gear = 'body weight' | 'dumbbell' | 'barbell' | 'machine' | 'cable' | 'kettlebell' | 'band';

/** What a commercial gym has. */
export const FULL_GYM: Gear[] = ['barbell', 'dumbbell', 'machine', 'cable', 'kettlebell'];

/** The gear a catalogue exercise needs; null for things like exercise balls and sleds. */
export function gearFor(equipment: string): Gear | null {
  if (equipment === 'smith machine') return 'machine';
  if (equipment === 'ez bar') return 'barbell';
  return equipment === 'body weight' || equipment === 'band' || FULL_GYM.includes(equipment as Gear)
    ? (equipment as Gear)
    : null;
}

export type Pattern =
  | 'squat'
  | 'lunge'
  | 'hinge'
  | 'push'
  | 'press'
  | 'row'
  | 'pull'
  | 'core'
  | 'biceps'
  | 'triceps'
  | 'side delts'
  | 'calves'
  | 'cardio';

export type Joint = 'knee' | 'back' | 'shoulder' | 'wrist';

export interface LibraryExercise {
  id: string;
  name: string;
  pattern: Pattern;
  target: string;
  gear: Gear;
  /** Joints this exercise loads heavily. */
  stresses: Joint[];
  cue: string;
}

type Row = [string, string, Pattern, string, Gear, Joint[], string];

/**
 * Within a movement, the first ones are the main lifts and are picked first.
 * Body weight exercises that need a gym station count as machines.
 */
const ROWS: Row[] = [
  ['back-squat', 'Barbell back squat', 'squat', 'quads', 'barbell', ['knee', 'back'], 'Brace before you go down.'],
  ['goblet-squat', 'Dumbbell goblet squat', 'squat', 'quads', 'dumbbell', ['knee'], 'Hold the weight against your chest.'],
  ['leg-press', 'Leg press', 'squat', 'quads', 'machine', ['knee'], 'Lower until your hips are about to lift, then press.'],
  ['hack-squat-machine', 'Hack squat machine', 'squat', 'quads', 'machine', ['knee'], 'Keep your back flat on the pad.'],
  ['front-squat', 'Barbell front squat', 'squat', 'quads', 'barbell', ['knee', 'wrist'], 'Keep your elbows high.'],
  ['kb-goblet-squat', 'Kettlebell goblet squat', 'squat', 'quads', 'kettlebell', ['knee'], 'Elbows inside your knees at the bottom.'],
  ['leg-extension', 'Leg extension', 'squat', 'quads', 'machine', ['knee'], 'Pause for a second with your legs straight.'],
  ['smith-squat', 'Smith machine squat', 'squat', 'quads', 'machine', ['knee'], 'Set your feet slightly in front of the bar.'],
  ['dumbbell-squat', 'Dumbbell squat', 'squat', 'quads', 'dumbbell', ['knee'], 'Keep the dumbbells close to your legs.'],
  ['sumo-squat', 'Dumbbell sumo squat', 'squat', 'quads', 'dumbbell', ['knee'], 'Push your knees out over your toes.'],
  ['box-squat', 'Barbell box squat', 'squat', 'quads', 'barbell', ['knee', 'back'], 'Touch the box softly; do not sit down on it.'],
  ['zercher-squat', 'Zercher squat', 'squat', 'quads', 'barbell', ['knee', 'back'], 'Hold the bar tight in the crook of your elbows.'],
  ['double-kettlebell-front-squat', 'Double kettlebell front squat', 'squat', 'quads', 'kettlebell', ['knee', 'wrist'], 'Rest the bells on your forearms.'],
  ['single-leg-extension', 'Single-leg extension', 'squat', 'quads', 'machine', ['knee'], 'Match the reps on both legs.'],
  ['narrow-stance-leg-press', 'Narrow-stance leg press', 'squat', 'quads', 'machine', ['knee'], 'Keep your knees in line with your toes.'],
  ['kettlebell-sumo-squat', 'Kettlebell sumo squat', 'squat', 'adductors', 'kettlebell', ['knee'], 'Let the bell hang straight down.'],
  ['machine-hip-adduction', 'Machine hip adduction', 'squat', 'adductors', 'machine', [], 'Squeeze slowly, then open under control.'],
  ['band-squat', 'Band squat', 'squat', 'quads', 'band', ['knee'], 'Push against the band all the way up.'],
  ['bw-squat', 'Air squat', 'squat', 'quads', 'body weight', ['knee'], 'Sit down between your heels.'],
  ['db-lunge', 'Dumbbell lunge', 'lunge', 'glutes', 'dumbbell', ['knee'], 'Push through your front heel.'],
  ['bulgarian-split-squat', 'Bulgarian split squat', 'lunge', 'quads', 'dumbbell', ['knee'], 'Put most of your weight on the front leg.'],
  ['smith-machine-bulgarian-split-squat', 'Smith machine Bulgarian split squat', 'lunge', 'quads', 'machine', ['knee'], 'Set the bench first, then find your balance.'],
  ['barbell-split-squat', 'Barbell split squat', 'lunge', 'quads', 'barbell', ['knee', 'back'], 'Drop straight down, with a tall chest.'],
  ['dumbbell-step-up', 'Dumbbell step-up', 'lunge', 'quads', 'dumbbell', ['knee'], 'Push with the leg on the box, not the one below.'],
  ['bb-lunge', 'Barbell lunge', 'lunge', 'glutes', 'barbell', ['knee', 'back'], 'Take a long, steady step.'],
  ['barbell-bulgarian-split-squat', 'Barbell Bulgarian split squat', 'lunge', 'quads', 'barbell', ['knee', 'back'], 'Lower slowly until your back knee is near the floor.'],
  ['barbell-step-up', 'Barbell step-up', 'lunge', 'quads', 'barbell', ['knee', 'back'], 'Stand all the way up before you step down.'],
  ['dumbbell-reverse-lunge', 'Dumbbell reverse lunge', 'lunge', 'quads', 'dumbbell', ['knee'], 'Step back softly and keep your front heel down.'],
  ['barbell-walking-lunge', 'Barbell walking lunge', 'lunge', 'quads', 'barbell', ['knee', 'back'], 'Pause between steps if you wobble.'],
  ['side-lunge', 'Side lunge', 'lunge', 'adductors', 'dumbbell', ['knee'], 'Sit into the bending leg and keep the other straight.'],
  ['machine-hip-abduction', 'Machine hip abduction', 'lunge', 'abductors', 'machine', [], 'Lean forward slightly and open slowly.'],
  ['band-walk', 'Lateral band walk', 'lunge', 'abductors', 'band', [], 'Small steps, and keep the band tight.'],
  ['split-squat', 'Split squat', 'lunge', 'quads', 'body weight', ['knee'], 'Drop straight down, not forward.'],
  ['walking-lunge', 'Walking lunge', 'lunge', 'quads', 'body weight', ['knee'], 'Take long steps and stay tall.'],
  ['bb-deadlift', 'Barbell deadlift', 'hinge', 'glutes', 'barbell', ['back'], 'Keep the bar against your legs.'],
  ['romanian-deadlift', 'Romanian deadlift', 'hinge', 'hamstrings', 'barbell', ['back'], 'Stop when you feel your hamstrings stretch.'],
  ['leg-curl', 'Lying leg curl', 'hinge', 'hamstrings', 'machine', [], 'Keep your hips down on the pad.'],
  ['db-rdl', 'Dumbbell Romanian deadlift', 'hinge', 'hamstrings', 'dumbbell', ['back'], 'Push your hips back, not down.'],
  ['hip-thrust', 'Barbell hip thrust', 'hinge', 'glutes', 'barbell', [], 'Finish with your ribs down and your hips level.'],
  ['seated-leg-curl', 'Seated leg curl', 'hinge', 'hamstrings', 'machine', [], 'Curl fully, then take three seconds to return.'],
  ['cable-pull-through', 'Cable pull-through', 'hinge', 'glutes', 'cable', [], 'Finish by standing tall.'],
  ['kb-swing', 'Kettlebell swing', 'hinge', 'glutes', 'kettlebell', ['back'], 'Snap your hips; your arms just follow.'],
  ['trap-bar-deadlift', 'Trap bar deadlift', 'hinge', 'quads', 'barbell', ['back'], 'Push the floor away with your whole foot.'],
  ['sumo-deadlift', 'Sumo deadlift', 'hinge', 'hamstrings', 'barbell', ['back'], 'Open your knees and keep your chest up.'],
  ['glute-ham-raise', 'Glute ham raise', 'hinge', 'hamstrings', 'machine', ['knee'], 'Lower slowly and keep your hips straight.'],
  ['single-leg-deadlift', 'Single-leg deadlift', 'hinge', 'hamstrings', 'kettlebell', ['back'], 'Keep your hips facing the floor.'],
  ['standing-leg-curl', 'Standing leg curl', 'hinge', 'hamstrings', 'machine', [], 'Keep your thigh still.'],
  ['cable-kickback', 'Cable kickback', 'hinge', 'glutes', 'cable', [], 'Squeeze at the back without arching.'],
  ['reverse-hyperextension', 'Reverse hyperextension', 'hinge', 'hamstrings', 'machine', [], 'Lift with your glutes; do not swing.'],
  ['good-morning', 'Barbell good morning', 'hinge', 'hamstrings', 'barbell', ['back'], 'Start very light and keep your back flat.'],
  ['stiff-leg-deadlift', 'Stiff-leg deadlift', 'hinge', 'hamstrings', 'barbell', ['back'], 'Lower the bar slowly, close to your shins.'],
  ['dumbbell-single-leg-deadlift', 'Dumbbell single-leg deadlift', 'hinge', 'hamstrings', 'dumbbell', ['back'], 'Reach back with your free leg.'],
  ['barbell-glute-bridge', 'Barbell glute bridge', 'hinge', 'glutes', 'barbell', [], 'Pause at the top of every rep.'],
  ['band-pull-through', 'Band pull-through', 'hinge', 'glutes', 'band', [], 'Let the band pull your hips back.'],
  ['back-extension', 'Back extension', 'hinge', 'spine', 'machine', ['back'], 'Stop when your body is in a straight line.'],
  ['glute-bridge', 'Glute bridge', 'hinge', 'glutes', 'body weight', [], 'Pause and squeeze at the top.'],
  ['single-leg-glute-bridge', 'Single-leg glute bridge', 'hinge', 'glutes', 'body weight', [], 'Keep both hips at the same height.'],
  ['bb-bench', 'Barbell bench press', 'push', 'pectorals', 'barbell', ['shoulder', 'wrist'], 'Pull your shoulder blades together.'],
  ['incline-dumbbell-press', 'Incline dumbbell press', 'push', 'pectorals', 'dumbbell', ['shoulder'], 'Press up and slightly in.'],
  ['machine-chest-press', 'Machine chest press', 'push', 'pectorals', 'machine', ['shoulder'], 'Set the seat so the handles meet mid chest.'],
  ['cable-fly', 'Cable crossover', 'push', 'pectorals', 'cable', ['shoulder'], 'Hug wide, elbows softly bent.'],
  ['db-bench', 'Dumbbell bench press', 'push', 'pectorals', 'dumbbell', ['shoulder'], 'Lower until your elbows reach bench height.'],
  ['incline-bench-press', 'Incline barbell bench press', 'push', 'pectorals', 'barbell', ['shoulder', 'wrist'], 'Touch the bar to your upper chest.'],
  ['pec-deck', 'Pec deck', 'push', 'pectorals', 'machine', ['shoulder'], 'Bring your elbows together, not just your hands.'],
  ['low-cable-crossover', 'Low cable crossover', 'push', 'pectorals', 'cable', ['shoulder'], 'Finish with your hands at chin height.'],
  ['plate-loaded-incline-press', 'Plate-loaded incline press', 'push', 'pectorals', 'machine', ['shoulder'], 'Keep your shoulders down on the pad.'],
  ['smith-incline-press', 'Smith machine incline press', 'push', 'pectorals', 'machine', ['shoulder'], 'Lower the bar to your upper chest.'],
  ['decline-bench-press', 'Decline barbell bench press', 'push', 'pectorals', 'barbell', ['shoulder', 'wrist'], 'Lower the bar to the bottom of your chest.'],
  ['dumbbell-fly', 'Dumbbell fly', 'push', 'pectorals', 'dumbbell', ['shoulder'], 'Open wide until you feel a stretch.'],
  ['incline-dumbbell-fly', 'Incline dumbbell fly', 'push', 'pectorals', 'dumbbell', ['shoulder'], 'Keep the same bend in your elbows.'],
  ['incline-cable-fly', 'Incline cable fly', 'push', 'pectorals', 'cable', ['shoulder'], 'Bring your hands together over your upper chest.'],
  ['cable-chest-press', 'Standing cable chest press', 'push', 'pectorals', 'cable', ['shoulder'], 'Brace your middle and press straight ahead.'],
  ['smith-bench-press', 'Smith machine bench press', 'push', 'pectorals', 'machine', ['shoulder', 'wrist'], 'Line the bar up with your mid chest first.'],
  ['plate-loaded-chest-press', 'Plate-loaded chest press', 'push', 'pectorals', 'machine', ['shoulder'], 'Press without locking your elbows hard.'],
  ['decline-dumbbell-press', 'Decline dumbbell press', 'push', 'pectorals', 'dumbbell', ['shoulder'], 'Lower the weights beside your lower chest.'],
  ['dumbbell-pullover', 'Dumbbell pullover', 'push', 'pectorals', 'dumbbell', ['shoulder'], 'Reach back only as far as feels easy.'],
  ['one-arm-kettlebell-floor-press', 'One-arm kettlebell floor press', 'push', 'pectorals', 'kettlebell', [], 'Keep your wrist straight under the bell.'],
  ['band-chest-press', 'Band chest press', 'push', 'pectorals', 'band', [], 'Step forward until the band is tight.'],
  ['push-up', 'Push-up', 'push', 'pectorals', 'body weight', ['wrist'], 'Move your chest and hips together.'],
  ['incline-push-up', 'Incline push-up', 'push', 'pectorals', 'body weight', ['wrist'], 'A higher surface makes it easier.'],
  ['decline-push-up', 'Decline push-up', 'push', 'pectorals', 'body weight', ['wrist'], 'Keep your middle tight so your back stays straight.'],
  ['chest-dip', 'Chest dip', 'push', 'pectorals', 'machine', ['shoulder'], 'Lean forward and lower slowly.'],
  ['bb-press', 'Barbell overhead press', 'press', 'delts', 'barbell', ['shoulder', 'back'], 'Squeeze your glutes as you press.'],
  ['seated-dumbbell-press', 'Seated dumbbell press', 'press', 'delts', 'dumbbell', ['shoulder'], 'Keep your lower back on the pad.'],
  ['machine-shoulder-press', 'Machine shoulder press', 'press', 'delts', 'machine', ['shoulder'], 'Start with the handles at ear height.'],
  ['db-press', 'Standing dumbbell press', 'press', 'delts', 'dumbbell', ['shoulder'], 'Finish with your arms by your ears.'],
  ['arnold-press', 'Arnold press', 'press', 'delts', 'dumbbell', ['shoulder'], 'Turn your palms as you press.'],
  ['cable-shoulder-press', 'Cable shoulder press', 'press', 'delts', 'cable', ['shoulder'], 'Press evenly with both arms.'],
  ['smith-shoulder-press', 'Smith machine shoulder press', 'press', 'delts', 'machine', ['shoulder'], 'Bring the bar down to chin height.'],
  ['push-press', 'Push press', 'press', 'delts', 'barbell', ['shoulder', 'back'], 'A short dip, then drive with your legs.'],
  ['kettlebell-press', 'One-arm kettlebell press', 'press', 'delts', 'kettlebell', ['shoulder'], 'Keep your forearm straight up.'],
  ['landmine-press', 'Landmine press', 'press', 'delts', 'barbell', [], 'Lean in slightly as you press.'],
  ['seated-barbell-press', 'Seated barbell press', 'press', 'delts', 'barbell', ['shoulder'], 'Move your head back, then through.'],
  ['plate-loaded-shoulder-press', 'Plate-loaded shoulder press', 'press', 'delts', 'machine', ['shoulder'], 'Lower until your hands reach your ears.'],
  ['band-press', 'Band shoulder press', 'press', 'delts', 'band', ['shoulder'], 'Control the band on the way down.'],
  ['pike-push-up', 'Pike push-up', 'press', 'delts', 'body weight', ['shoulder', 'wrist'], 'Lower the top of your head to the floor.'],
  ['bb-row', 'Bent-over barbell row', 'row', 'upper back', 'barbell', ['back'], 'Keep your torso still.'],
  ['cable-row', 'Seated cable row', 'row', 'upper back', 'cable', [], 'Let your shoulders reach, then pull.'],
  ['chest-supported-row', 'Chest-supported row', 'row', 'upper back', 'dumbbell', [], 'Keep your chest on the bench.'],
  ['plate-loaded-row', 'Plate-loaded row', 'row', 'lats', 'machine', [], 'Squeeze your shoulder blades for a second.'],
  ['t-bar-row', 'T-bar row', 'row', 'upper back', 'barbell', ['back'], 'Pull the bar to your upper stomach.'],
  ['db-row', 'One-arm dumbbell row', 'row', 'upper back', 'dumbbell', ['back'], 'Drive your elbow to your hip.'],
  ['chest-supported-t-bar-row', 'Chest-supported T-bar row', 'row', 'upper back', 'machine', [], 'Lead with your elbows, not your hands.'],
  ['one-arm-seated-cable-row', 'One-arm seated cable row', 'row', 'upper back', 'cable', [], 'Turn a little and reach at the front.'],
  ['plate-loaded-high-row', 'Plate-loaded high row', 'row', 'upper back', 'machine', [], 'Pull your elbows down and back.'],
  ['smith-row', 'Smith machine row', 'row', 'upper back', 'machine', ['back'], 'Pull the bar to your belly button.'],
  ['reverse-grip-row', 'Reverse-grip barbell row', 'row', 'upper back', 'barbell', ['back', 'wrist'], 'Keep your elbows close to your sides.'],
  ['two-dumbbell-row', 'Bent-over dumbbell row', 'row', 'upper back', 'dumbbell', ['back'], 'Hinge at the hips and hold still.'],
  ['kettlebell-row', 'One-arm kettlebell row', 'row', 'upper back', 'kettlebell', ['back'], 'Rest your free hand on something solid.'],
  ['seal-row', 'Seal row', 'row', 'upper back', 'barbell', [], 'Pull until the bar meets the bench.'],
  ['standing-cable-row', 'Standing cable row', 'row', 'upper back', 'cable', [], 'Stand tall; do not lean back.'],
  ['band-row', 'Band row', 'row', 'upper back', 'band', [], 'Pause when your hands reach your ribs.'],
  ['inverted-row', 'Inverted row', 'row', 'upper back', 'body weight', [], 'Pull your chest to the bar.'],
  ['pulldown', 'Lat pulldown', 'pull', 'lats', 'cable', [], 'Lead with your elbows.'],
  ['pull-up', 'Pull-up', 'pull', 'lats', 'body weight', ['shoulder'], 'Start each rep from a full hang.'],
  ['close-grip-pulldown', 'Close-grip pulldown', 'pull', 'lats', 'cable', [], 'Pull the handle to your upper chest.'],
  ['chin-up', 'Chin-up', 'pull', 'lats', 'body weight', ['shoulder'], 'Pull your chest up to the bar.'],
  ['straight-arm-pulldown', 'Straight-arm pulldown', 'pull', 'lats', 'cable', [], 'Sweep the bar down to your thighs.'],
  ['one-arm-lat-pulldown', 'One-arm lat pulldown', 'pull', 'lats', 'cable', [], 'Reach up fully between reps.'],
  ['v-bar-pulldown', 'V-bar pulldown', 'pull', 'lats', 'cable', [], 'Lean back a little and hold it.'],
  ['bent-arm-dumbbell-pullover', 'Bent-arm dumbbell pullover', 'pull', 'pectorals', 'dumbbell', ['shoulder'], 'Pull with your back, not your arms.'],
  ['underhand-pulldown', 'Underhand pulldown', 'pull', 'lats', 'cable', [], 'Keep your elbows in front of you.'],
  ['band-pulldown', 'Band pulldown', 'pull', 'lats', 'band', [], 'Keep your ribs down.'],
  ['cable-crunch', 'Kneeling cable crunch', 'core', 'abs', 'cable', ['knee', 'back'], 'Round down with your ribs, not your arms.'],
  ['hanging-leg-raise', 'Hanging leg raise', 'core', 'abs', 'machine', ['shoulder'], 'Lift without swinging.'],
  ['ab-crunch-machine', 'Ab crunch machine', 'core', 'abs', 'machine', ['back'], 'Curl your ribs towards your hips.'],
  ['plank', 'Plank', 'core', 'abs', 'body weight', [], 'Breathe, and tuck your hips slightly.'],
  ['cable-woodchop', 'Cable woodchop', 'core', 'abs', 'cable', ['back'], 'Turn your hips and shoulders together.'],
  ['pallof-press', 'Pallof press', 'core', 'abs', 'cable', [], 'Do not let the cable turn you.'],
  ['dead-bug', 'Dead bug', 'core', 'abs', 'body weight', [], 'Press your lower back into the floor.'],
  ['dumbbell-russian-twist', 'Dumbbell Russian twist', 'core', 'abs', 'dumbbell', ['back'], 'Turn your chest, not just your arms.'],
  ['captains-chair-knee-raise', 'Captain\'s chair knee raise', 'core', 'abs', 'machine', [], 'Curl your hips up at the top.'],
  ['barbell-rollout', 'Barbell rollout', 'core', 'abs', 'barbell', ['back', 'shoulder'], 'Go only as far as your back stays flat.'],
  ['leg-raise', 'Lying leg raise', 'core', 'abs', 'body weight', ['back'], 'Lower slowly; stop before your back lifts.'],
  ['dumbbell-side-bend', 'Dumbbell side bend', 'core', 'abs', 'dumbbell', ['back'], 'Bend straight to the side.'],
  ['decline-crunch', 'Decline crunch', 'core', 'abs', 'machine', ['back'], 'Lift your shoulders, not your neck.'],
  ['band-pallof-press', 'Band Pallof press', 'core', 'abs', 'band', [], 'Hold for two breaths with straight arms.'],
  ['bicycle-crunch', 'Bicycle crunch', 'core', 'abs', 'body weight', ['back'], 'Slow and controlled beats fast.'],
  ['side-plank', 'Side plank', 'core', 'abs', 'body weight', ['shoulder'], 'Keep your hips high.'],
  ['bb-curl', 'Barbell curl', 'biceps', 'biceps', 'barbell', ['wrist'], 'No swinging from the hips.'],
  ['incline-dumbbell-curl', 'Incline dumbbell curl', 'biceps', 'biceps', 'dumbbell', [], 'Let your arms hang straight at the bottom.'],
  ['cable-curl', 'Cable curl', 'biceps', 'biceps', 'cable', [], 'Keep the tension on at the bottom.'],
  ['machine-preacher-curl', 'Machine preacher curl', 'biceps', 'biceps', 'machine', [], 'Do not let the weight drop.'],
  ['hammer-curl', 'Hammer curl', 'biceps', 'biceps', 'dumbbell', [], 'Keep your palms facing each other.'],
  ['ez-bar-curl', 'EZ-bar curl', 'biceps', 'biceps', 'barbell', [], 'Hold the angled part of the bar.'],
  ['db-curl', 'Dumbbell curl', 'biceps', 'biceps', 'dumbbell', [], 'Keep your elbows by your sides.'],
  ['preacher-curl', 'Preacher curl', 'biceps', 'biceps', 'barbell', ['wrist'], 'Lower almost to straight, then curl.'],
  ['rope-hammer-curl', 'Rope hammer curl', 'biceps', 'biceps', 'cable', [], 'Split the rope at the top.'],
  ['concentration-curl', 'Concentration curl', 'biceps', 'biceps', 'dumbbell', [], 'Rest your elbow against your thigh.'],
  ['high-cable-curl', 'High cable curl', 'biceps', 'biceps', 'cable', [], 'Keep your upper arms level.'],
  ['machine-biceps-curl', 'Machine biceps curl', 'biceps', 'biceps', 'machine', [], 'Line your elbows up with the pivot.'],
  ['ez-bar-spider-curl', 'EZ-bar spider curl', 'biceps', 'biceps', 'barbell', [], 'Keep your upper arms still and vertical.'],
  ['zottman-curl', 'Zottman curl', 'biceps', 'biceps', 'dumbbell', ['wrist'], 'Turn your palms down before you lower.'],
  ['cross-body-hammer-curl', 'Cross-body hammer curl', 'biceps', 'biceps', 'dumbbell', [], 'Curl towards the opposite shoulder.'],
  ['band-curl', 'Band curl', 'biceps', 'biceps', 'band', [], 'Take three seconds to lower.'],
  ['cable-pushdown', 'Cable pushdown', 'triceps', 'triceps', 'cable', [], 'Lock your upper arms in place.'],
  ['skullcrusher', 'EZ-bar skullcrusher', 'triceps', 'triceps', 'barbell', ['shoulder'], 'Lower the bar behind your forehead.'],
  ['db-triceps', 'Overhead dumbbell extension', 'triceps', 'triceps', 'dumbbell', ['shoulder'], 'Point your elbows forward.'],
  ['machine-triceps-extension', 'Machine triceps extension', 'triceps', 'triceps', 'machine', [], 'Straighten your arms fully each rep.'],
  ['rope-pushdown', 'Rope pushdown', 'triceps', 'triceps', 'cable', [], 'Pull the rope apart at the bottom.'],
  ['close-grip-bench-press', 'Close-grip bench press', 'triceps', 'triceps', 'barbell', ['shoulder', 'wrist'], 'Hands at shoulder width, elbows in.'],
  ['dip-machine', 'Dip machine', 'triceps', 'triceps', 'machine', ['shoulder'], 'Press down until your arms are straight.'],
  ['cable-overhead-extension', 'Overhead rope extension', 'triceps', 'triceps', 'cable', ['shoulder'], 'Lean forward and keep your elbows still.'],
  ['dumbbell-skullcrusher', 'Lying dumbbell extension', 'triceps', 'triceps', 'dumbbell', ['shoulder'], 'Lower the weights beside your ears.'],
  ['one-arm-cable-pushdown', 'One-arm cable pushdown', 'triceps', 'triceps', 'cable', [], 'Keep your shoulder down.'],
  ['triceps-kickback', 'Triceps kickback', 'triceps', 'triceps', 'dumbbell', [], 'Hold your upper arm level with your back.'],
  ['kettlebell-triceps-extension', 'Overhead kettlebell extension', 'triceps', 'triceps', 'kettlebell', ['shoulder'], 'Keep your ribs down as you reach up.'],
  ['triceps-dip', 'Triceps dip', 'triceps', 'triceps', 'machine', ['shoulder', 'wrist'], 'Stay upright and lower slowly.'],
  ['band-pushdown', 'Band pushdown', 'triceps', 'triceps', 'band', [], 'Spread the band at the bottom.'],
  ['close-push-up', 'Close-grip push-up', 'triceps', 'triceps', 'body weight', ['wrist'], 'Brush your ribs with your elbows.'],
  ['bench-dip', 'Bench dip', 'triceps', 'triceps', 'body weight', ['shoulder', 'wrist'], 'Stay close to the bench.'],
  ['lateral-raise', 'Dumbbell lateral raise', 'side delts', 'delts', 'dumbbell', ['shoulder'], 'Stop at shoulder height.'],
  ['face-pull', 'Face pull', 'side delts', 'delts', 'cable', [], 'Pull the rope towards your eyebrows.'],
  ['reverse-pec-deck', 'Reverse pec deck', 'side delts', 'delts', 'machine', [], 'Open wide with soft elbows.'],
  ['cable-lateral-raise', 'Cable lateral raise', 'side delts', 'delts', 'cable', ['shoulder'], 'Lift slowly; do not lean.'],
  ['seated-rear-delt-raise', 'Seated rear delt raise', 'side delts', 'delts', 'dumbbell', [], 'Lead with your little fingers.'],
  ['seated-dumbbell-lateral-raise', 'Seated dumbbell lateral raise', 'side delts', 'delts', 'dumbbell', ['shoulder'], 'Sit tall and do not swing.'],
  ['barbell-shrug', 'Barbell shrug', 'side delts', 'traps', 'barbell', [], 'Lift straight up and hold for a second.'],
  ['reverse-fly', 'Bent-over reverse fly', 'side delts', 'delts', 'dumbbell', ['back'], 'Hinge over and keep your neck long.'],
  ['front-raise', 'Dumbbell front raise', 'side delts', 'delts', 'dumbbell', ['shoulder'], 'Raise to eye level, no higher.'],
  ['cable-front-raise', 'Cable front raise', 'side delts', 'delts', 'cable', ['shoulder'], 'Keep your body still.'],
  ['dumbbell-shrug', 'Dumbbell shrug', 'side delts', 'traps', 'dumbbell', [], 'Think of touching your ears.'],
  ['kettlebell-high-pull', 'Kettlebell sumo high pull', 'side delts', 'traps', 'kettlebell', ['shoulder', 'back'], 'Drive with your hips first.'],
  ['band-pull-apart', 'Band pull-apart', 'side delts', 'delts', 'band', [], 'Squeeze your shoulder blades together.'],
  ['band-lateral-raise', 'Band lateral raise', 'side delts', 'delts', 'band', ['shoulder'], 'Lift your elbows, not your hands.'],
  ['standing-calf-raise-machine', 'Standing calf raise machine', 'calves', 'calves', 'machine', [], 'Drop your heels low before each rep.'],
  ['seated-calf-raise', 'Seated calf raise', 'calves', 'calves', 'machine', [], 'Pause at the top for two seconds.'],
  ['dumbbell-calf-raise', 'Dumbbell calf raise', 'calves', 'calves', 'dumbbell', [], 'Rise straight up onto your big toes.'],
  ['leg-press-calf-raise', 'Leg press calf raise', 'calves', 'calves', 'machine', [], 'Move only your ankles.'],
  ['barbell-calf-raise', 'Barbell calf raise', 'calves', 'calves', 'barbell', ['back'], 'Stand tall and rise slowly.'],
  ['smith-calf-raise', 'Smith machine calf raise', 'calves', 'calves', 'machine', [], 'Stand on a step for a longer stretch.'],
  ['calf-raise', 'Calf raise', 'calves', 'calves', 'body weight', [], 'Pause at the top and the bottom.'],
  ['donkey-calf-raise', 'Donkey calf raise', 'calves', 'calves', 'body weight', [], 'Keep your legs straight.'],
  ['rowing-machine', 'Rowing machine', 'cardio', 'cardiovascular system', 'machine', ['back'], 'Push with your legs before you pull.'],
  ['treadmill-run', 'Treadmill run', 'cardio', 'cardiovascular system', 'machine', ['knee'], 'Short, quick steps.'],
  ['stationary-bike', 'Stationary bike', 'cardio', 'cardiovascular system', 'machine', [], 'Keep a steady rhythm.'],
  ['stair-climber', 'Stair climber', 'cardio', 'cardiovascular system', 'machine', ['knee'], 'Stand tall and do not lean on the rails.'],
  ['elliptical-trainer', 'Elliptical trainer', 'cardio', 'cardiovascular system', 'machine', [], 'Push and pull with your arms too.'],
  ['mountain-climber', 'Mountain climber', 'cardio', 'cardiovascular system', 'body weight', ['knee', 'wrist'], 'Quick feet, quiet hips.'],
  ['burpee', 'Burpee', 'cardio', 'cardiovascular system', 'body weight', ['knee', 'wrist'], 'Find a pace you can hold.'],
  ['jump-rope', 'Jump rope', 'cardio', 'cardiovascular system', 'body weight', ['knee'], 'Jump just high enough to clear the rope.'],
  ['march', 'High-knee march', 'cardio', 'cardiovascular system', 'body weight', [], 'Drive your arms as well as your knees.'],
];

export const LIBRARY: LibraryExercise[] = ROWS.map(
  ([id, name, pattern, target, gear, stresses, cue]) => ({
    id,
    name,
    pattern,
    target,
    gear,
    stresses,
    cue,
  })
);

export const findLibraryExercise = (id: string): LibraryExercise | undefined =>
  LIBRARY.find(exercise => exercise.id === id);
