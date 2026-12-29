export type Goal = 'consistency' | 'strength' | 'move_more'
export type Setting = 'home' | 'minimal' | 'gym'
export type ComfortLevel = 'brand_new' | 'returning' | 'steady'
export type SessionMode = 'flex' | 'full'
export type Pattern = 'squat' | 'hinge' | 'push' | 'pull' | 'core' | 'cardio' | 'mobility'
export type Tab = 'today' | 'train' | 'squad' | 'fuel' | 'coach'

export interface UserProfile {
  id: string
  displayName: string
  goal: Goal
  setting: Setting
  comfortLevel: ComfortLevel
  targetMinutesPerDay: number
  ifThenAnchor: string
  quietHourSlot: string
  streakDays: number
  longestStreak: number
  totalActiveDays: number
  xp: number
  freezesRemaining: number
  freezeMonth: string
  missedDaysCount: number
  onboardingDone: boolean
  musicVibe: 'pump' | 'chill' | 'bollywood'
  formChecks: number
}

export interface Exercise {
  id: string
  name: string
  pattern: Pattern
  force: string
  level: string
  mechanic: string
  equipment: string
  primaryMuscles: string[]
  secondaryMuscles: string[]
  instructions: string[]
  setupCue: string
  safetyCue: string
  progressionParentId?: string
  defaultSets: number
  defaultRepsOrSec: string
  imageUrl: string | null
  isFlexEligible: boolean
}

export interface CompletedExercise {
  exerciseId: string
  setsDone: number
  repsOrSec: string
  rpeEasyToHard: 1 | 2 | 3 | 4 | 5
}

export interface WorkoutSession {
  id: string
  dateIso: string
  mode: SessionMode
  durationMin: number
  completedExercises: CompletedExercise[]
  musclesTrained: string[]
  xpEarned: number
  raidContributionPct: number
  formLensUsed: boolean
}

export interface SquadMember {
  id: string
  name: string
  avatarInitials: string
  targetMin: number
  doneToday: boolean
  streakDays: number
  lastSeenText: string
  weekPoints: number
  musclesThisWeek: string[]
}

export interface Raid {
  title: string
  weekLabel: string
  targetPoints: number
  currentPoints: number
  bossMaxHp: number
  bossHpRemaining: number
  daysLeft: number
}

export interface FeedItem {
  id: string
  memberId: string
  type: 'workout' | 'flex' | 'nudge' | 'kudos' | 'freeze'
  text: string
  timestampIso: string
  reactions: number
}

export interface SquadState {
  squadId: string
  name: string
  inviteCode: string
  members: SquadMember[]
  activeRaid: Raid
  feed: FeedItem[]
  nudgedAt: Record<string, number>
  freezeTokens: number
  tokenDay: string
}

export interface FoodItem {
  id: string
  name: string
  aliases: string[]
  unitLabel: string
  proteinBandG: number[]
  carbBandG: number[]
  fatBandG: number[]
  kcalBand: number[]
  tags: string[]
  quickChip: boolean
}

export type BalanceTag = 'protein-forward' | 'balanced' | 'carb-heavy' | 'light'

export interface MealEntry {
  id: string
  dateIso: string
  rawInput: string
  matchedFoodIds: string[]
  proteinBandG: [number, number]
  energyBandKcal: [number, number]
  balanceTag: BalanceTag
  source: 'chip' | 'text' | 'voice'
}
