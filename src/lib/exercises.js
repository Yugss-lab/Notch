// Exercise library: name | primary muscle | secondary muscles | type | equipment | aliases
// Add your own line here to make an exercise known to the importer and the Swap list.
export const MUSCLES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core']

const RAW = `
Barbell Bench Press|Chest|Triceps,Shoulders|compound|barbell|bench press,bench,flat bench,flat bench press
Incline Barbell Bench Press|Chest|Shoulders,Triceps|compound|barbell|incline bench press,incline bench
Dumbbell Bench Press|Chest|Triceps,Shoulders|compound|dumbbell|flat dumbbell press,dumbbell press
Incline Dumbbell Press|Chest|Shoulders,Triceps|compound|dumbbell|incline dumbbell bench press
Machine Chest Press|Chest|Triceps,Shoulders|compound|machine|chest press
Smith Machine Bench Press|Chest|Triceps,Shoulders|compound|machine|smith bench
Push-Up|Chest|Triceps,Core|compound|bodyweight|pushup,press up
Chest Dip|Chest|Triceps,Shoulders|compound|bodyweight|dip,dips
Cable Fly|Chest||isolation|cable|cable crossover,chest fly
Pec Deck|Chest||isolation|machine|machine fly,pec fly
Dumbbell Fly|Chest||isolation|dumbbell|flat fly
Barbell Row|Back|Biceps|compound|barbell|bent over row,bent over barbell row
Dumbbell Row|Back|Biceps|compound|dumbbell|one arm dumbbell row,single arm row
Seated Cable Row|Back|Biceps|compound|cable|cable row,seated row
Chest-Supported Row|Back|Biceps|compound|machine|machine row,t-bar row,t bar row
Lat Pulldown|Back|Biceps|compound|cable|pulldown,lat pull down
Pull-Up|Back|Biceps|compound|bodyweight|pullup,chin up,chinup
Assisted Pull-Up|Back|Biceps|compound|machine|assisted pullup
Straight-Arm Pulldown|Back||isolation|cable|lat pushdown
Dumbbell Pullover|Back|Chest|isolation|dumbbell|pullover
Overhead Press|Shoulders|Triceps|compound|barbell|ohp,military press,barbell shoulder press,standing press
Dumbbell Shoulder Press|Shoulders|Triceps|compound|dumbbell|seated dumbbell press,shoulder press
Machine Shoulder Press|Shoulders|Triceps|compound|machine|
Arnold Press|Shoulders|Triceps|compound|dumbbell|
Lateral Raise|Shoulders||isolation|dumbbell|side raise,dumbbell lateral raise,side lateral raise
Cable Lateral Raise|Shoulders||isolation|cable|
Machine Lateral Raise|Shoulders||isolation|machine|
Face Pull|Shoulders|Back|isolation|cable|
Reverse Pec Deck|Shoulders|Back|isolation|machine|rear delt fly,reverse fly
Barbell Curl|Biceps||isolation|barbell|bicep curl,curl
EZ-Bar Curl|Biceps||isolation|barbell|ez curl
Dumbbell Curl|Biceps||isolation|dumbbell|dumbbell bicep curl
Hammer Curl|Biceps||isolation|dumbbell|
Incline Dumbbell Curl|Biceps||isolation|dumbbell|incline curl
Cable Curl|Biceps||isolation|cable|
Preacher Curl|Biceps||isolation|machine|
Triceps Pushdown|Triceps||isolation|cable|tricep pushdown,rope pushdown,cable pushdown
Overhead Triceps Extension|Triceps||isolation|cable|overhead extension,tricep extension
Skull Crusher|Triceps||isolation|barbell|lying tricep extension
Dumbbell Kickback|Triceps||isolation|dumbbell|tricep kickback
Close-Grip Bench Press|Triceps|Chest|compound|barbell|cgbp
Bench Dip|Triceps|Chest|compound|bodyweight|
Back Squat|Quads|Glutes,Hamstrings|compound|barbell|squat,barbell squat,barbell back squat
Front Squat|Quads|Glutes,Core|compound|barbell|
Hack Squat|Quads|Glutes|compound|machine|
Smith Machine Squat|Quads|Glutes|compound|machine|smith squat
Leg Press|Quads|Glutes,Hamstrings|compound|machine|
Goblet Squat|Quads|Glutes|compound|dumbbell|
Bulgarian Split Squat|Quads|Glutes|compound|dumbbell|split squat
Walking Lunge|Quads|Glutes,Hamstrings|compound|dumbbell|lunge,dumbbell lunge
Leg Extension|Quads||isolation|machine|quad extension
Deadlift|Hamstrings|Back,Glutes|compound|barbell|conventional deadlift,barbell deadlift
Romanian Deadlift|Hamstrings|Glutes,Back|compound|barbell|rdl,stiff leg deadlift
Dumbbell Romanian Deadlift|Hamstrings|Glutes|compound|dumbbell|dumbbell rdl
Seated Leg Curl|Hamstrings||isolation|machine|leg curl,hamstring curl
Lying Leg Curl|Hamstrings||isolation|machine|
Back Extension|Hamstrings|Glutes,Back|isolation|bodyweight|hyperextension
Hip Thrust|Glutes|Hamstrings|compound|barbell|barbell hip thrust
Machine Hip Thrust|Glutes|Hamstrings|compound|machine|glute drive
Cable Pull-Through|Glutes|Hamstrings|isolation|cable|
Glute Bridge|Glutes|Hamstrings|compound|bodyweight|
Hip Abduction|Glutes||isolation|machine|abductor
Standing Calf Raise|Calves||isolation|machine|calf raise
Seated Calf Raise|Calves||isolation|machine|
Dumbbell Calf Raise|Calves||isolation|dumbbell|
Leg Press Calf Raise|Calves||isolation|machine|calf press
Hanging Leg Raise|Core||isolation|bodyweight|leg raise,hanging knee raise
Cable Crunch|Core||isolation|cable|
Machine Crunch|Core||isolation|machine|
Ab Wheel Rollout|Core||isolation|bodyweight|ab wheel,rollout
Sit-Up|Core||isolation|bodyweight|situp,crunch
`

export const EXERCISES = RAW.trim().split('\n').map((line) => {
  const [name, muscle, secondary, type, equipment, aliases] = line.split('|')
  const list = (s) => (s ? s.split(',') : [])
  return { name, muscle, secondary: list(secondary), type, equipment, aliases: list(aliases) }
})

export const normalise = (s) =>
  s.toLowerCase()
    .replace(/\bdb\b/g, 'dumbbell').replace(/\bbb\b/g, 'barbell')
    .replace(/[^a-z0-9]+/g, ' ').trim()
    .split(' ').map((w) => (w.length > 3 && !w.endsWith('ss') ? w.replace(/s$/, '') : w)).join(' ')

const INDEX = new Map()
for (const ex of EXERCISES) for (const n of [ex.name, ...ex.aliases]) INDEX.set(normalise(n), ex)

// Used only when an imported name isn't in the library. First match wins.
const GUESSES = [
  [/calf|calve/, 'Calves', 'isolation'],
  [/crunch|plank|\bab\b|core|sit up|twist/, 'Core', 'isolation'],
  [/tricep|pushdown|skull|kickback/, 'Triceps', 'isolation'],
  [/leg curl|hamstring/, 'Hamstrings', 'isolation'],
  [/bicep|curl/, 'Biceps', 'isolation'],
  [/deadlift|rdl|good morning/, 'Hamstrings', 'compound'],
  [/leg extension/, 'Quads', 'isolation'],
  [/glute|hip/, 'Glutes', 'compound'],
  [/squat|leg press|lunge|step up/, 'Quads', 'compound'],
  [/raise|delt|face pull/, 'Shoulders', 'isolation'],
  [/shoulder|overhead|military/, 'Shoulders', 'compound'],
  [/fly|pec/, 'Chest', 'isolation'],
  [/row|pull|\blat\b|chin/, 'Back', 'compound'],
  [/bench|press|push|dip|chest/, 'Chest', 'compound'],
]

export function findExercise(name) {
  const n = normalise(name)
  if (INDEX.has(n)) return INDEX.get(n)
  // Otherwise the longest library name fully contained in what was typed ("Paused Bench Press")
  const words = new Set(n.split(' '))
  let best = null
  for (const [key, ex] of INDEX) {
    const parts = key.split(' ')
    if (parts.length > 1 && parts.every((p) => words.has(p)) && (!best || parts.length > best.len)) best = { ex, len: parts.length }
  }
  return best?.ex ?? null
}

/** Muscle, type and equipment for any name, falling back to keyword guesses. */
export function describe(name) {
  const hit = findExercise(name)
  if (hit) return { muscle: hit.muscle, secondary: hit.secondary, type: hit.type, equipment: hit.equipment, known: true }
  const n = normalise(name)
  const g = GUESSES.find(([re]) => re.test(n))
  const equipment = ['barbell', 'dumbbell', 'cable', 'machine'].find((e) => n.includes(e)) ?? 'other'
  return { muscle: g?.[1] ?? 'Chest', secondary: [], type: g?.[2] ?? 'compound', equipment, known: false }
}

/** Same-muscle options: same movement type first, then different equipment (yours is taken). */
export function alternatives(exercise) {
  const self = findExercise(exercise.name)
  const score = (e) => (e.type === exercise.type ? 2 : 0) + (e.equipment !== exercise.equipment ? 1 : 0)
  return EXERCISES
    .filter((e) => e.muscle === exercise.muscle && e !== self && normalise(e.name) !== normalise(exercise.name))
    .sort((a, b) => score(b) - score(a))
}
