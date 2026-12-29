import { FLEX_MINUTES } from './coachNova'

export const MAX_FREEZES = 2

export interface ComebackInput {
  streakCount: number
  freezesRemaining: number
  missedDays: number
  ifThenAnchor: string
}

export interface ComebackResult {
  tone: 'warm'
  freezesUsed: number
  freezesRemaining: number
  streakAfter: number
  outcome: 'protected' | 'fresh_start'
  headline: string
  message: string
  reasoning: string
}

export function comeback(input: ComebackInput): ComebackResult {
  const { streakCount, freezesRemaining, missedDays, ifThenAnchor } = input
  const covered = missedDays <= freezesRemaining
  const freezesUsed = covered ? missedDays : 0
  const left = freezesRemaining - freezesUsed
  if (covered) {
    return {
      tone: 'warm',
      freezesUsed,
      freezesRemaining: left,
      streakAfter: streakCount,
      outcome: 'protected',
      headline: 'Your streak is safe',
      message: `A streak freeze covered ${missedDays === 1 ? 'the day off' : `${missedDays} days off`}. Life happens. ${FLEX_MINUTES} minutes today keeps you moving. Your plan: ${ifThenAnchor}`,
      reasoning: `${missedDays} missed day(s), ${freezesRemaining} freeze(s) available, so ${freezesUsed} used and the ${streakCount}-day streak stays.`,
    }
  }
  return {
    tone: 'warm',
    freezesUsed: 0,
    freezesRemaining: left,
    streakAfter: 0,
    outcome: 'fresh_start',
    headline: 'Fresh start, same you',
    message: `Welcome back. Everything you have done still counts. Begin again with ${FLEX_MINUTES} easy minutes, or 5 if that is what today allows.`,
    reasoning: `${missedDays} missed day(s) is more than the ${freezesRemaining} freeze(s) available. Freezes are kept, the streak counter restarts, and total active days are untouched.`,
  }
}
