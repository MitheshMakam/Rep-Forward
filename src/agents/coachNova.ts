import raw from '../data/exercises.json'
import type { ComfortLevel, Exercise, Goal, Pattern, SessionMode, Setting } from '../types/domain'

/** Interview edit #1: change this one number and the whole app follows. */
export const FLEX_MINUTES = 10

export const EXERCISES = raw as Exercise[]
export const exerciseById = (id: string): Exercise | undefined => EXERCISES.find((e) => e.id === id)

export interface PlanItem {
  exerciseId: string
  sets: number
  reps: string
}

export interface Plan {
  title: string
  mode: SessionMode
  minutes: number
  items: PlanItem[]
  warmup: string
  why: string
}

export interface PlanRequest {
  goal?: Goal
  setting: Setting
  comfortLevel: ComfortLevel
  minutes: number
  recentMuscles: string[]
  seed: number
}

export function allowedFor(setting: Setting, e: Exercise): boolean {
  if (setting === 'gym') return true
  if (e.equipment === 'body only' || e.id === 'Walking_Outdoor') return true
  return setting === 'minimal' && e.equipment === 'dumbbell'
}

const LADDER: Pattern[] = ['squat', 'push', 'hinge', 'pull', 'core']
// Gentle, floor-or-desk friendly moves used first for brand-new users and Flex Reps.
const STARTERS = ['Bodyweight_Squat', 'Incline_Push-Up', 'Butt_Lift_Bridge', 'Superman', 'Dead_Bug', 'Plank']

function moveCount(minutes: number): number {
  if (minutes <= 5) return 3
  if (minutes <= 12) return 3
  if (minutes <= 30) return 5
  return 6
}

export function buildPlan(req: PlanRequest): Plan {
  const mode: SessionMode = req.minutes <= FLEX_MINUTES ? 'flex' : 'full'
  const count = moveCount(req.minutes)
  const pool = EXERCISES.filter((e) => allowedFor(req.setting, e))
  const items: PlanItem[] = []
  const used = new Set<string>()
  // Start the ladder where the body has worked least recently.
  const freshness = (p: Pattern) =>
    pool.filter((e) => e.pattern === p).some((e) => e.primaryMuscles.some((m) => req.recentMuscles.includes(m))) ? 1 : 0
  const patterns: Pattern[] = req.goal === 'move_more' ? ['cardio', 'mobility', ...LADDER] : [...LADDER]
  const order = patterns.sort((a, b) => freshness(a) - freshness(b))

  for (let i = 0; items.length < count && i < order.length * 3; i++) {
    const pattern = order[i % order.length]
    let options = pool.filter((e) => e.pattern === pattern && !used.has(e.id))
    if (mode === 'flex') options = options.filter((e) => e.isFlexEligible)
    if (req.goal === 'strength') options.sort((a, b) => Number(b.mechanic === 'compound') - Number(a.mechanic === 'compound'))
    if (req.comfortLevel === 'brand_new' && mode === 'flex') {
      const starters = options.filter((e) => STARTERS.includes(e.id))
      if (starters.length) options = starters
    } else if (req.setting !== 'home' && mode === 'full') {
      const equipped = options.filter((e) => e.equipment !== 'body only')
      if (equipped.length) options = equipped
    }
    if (!options.length) continue
    const pick = options[(req.seed + i) % options.length]
    used.add(pick.id)
    const sets = mode === 'flex' ? (req.minutes <= 5 ? 1 : 2) : req.comfortLevel === 'brand_new' ? 2 : pick.defaultSets
    items.push({ exerciseId: pick.id, sets, reps: pick.defaultRepsOrSec })
  }

  const where = req.setting === 'gym' ? 'gym' : req.setting === 'minimal' ? 'dumbbell' : 'home'
  return {
    title: mode === 'flex' ? `${req.minutes}-minute Flex Rep` : `${req.minutes}-minute ${where} session`,
    mode,
    minutes: req.minutes,
    items,
    warmup:
      req.minutes <= 12
        ? '1 minute of marching and arm circles before the first set.'
        : '3 to 5 minutes of easy walking, arm circles and slow squats before the first set.',
    why: `Picked ${items.length} beginner moves for ${where} training, covering ${[...new Set(items.map((i) => exerciseById(i.exerciseId)!.pattern))].join(', ')}. Patterns you trained less recently come first.`,
  }
}

/** Next alternative with the same movement pattern that fits the equipment setting. */
export function swapMove(currentId: string, setting: Setting, taken: string[]): Exercise | null {
  const current = exerciseById(currentId)
  if (!current) return null
  const options = EXERCISES.filter(
    (e) => e.pattern === current.pattern && allowedFor(setting, e) && (e.id === currentId || !taken.includes(e.id)),
  )
  if (options.length < 2) return null
  return options[(options.findIndex((e) => e.id === currentId) + 1) % options.length]
}
