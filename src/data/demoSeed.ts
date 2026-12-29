import type { SquadState, UserProfile, WorkoutSession } from '../types/domain'
import { addDays, daysLeftInWeek, monthKey } from '../lib/date'

// Entirely fictional demo personas.
export function seedProfile(now: Date): UserProfile {
  return {
    id: 'me',
    displayName: 'Aarav',
    goal: 'consistency',
    setting: 'home',
    comfortLevel: 'brand_new',
    targetMinutesPerDay: 10,
    ifThenAnchor: 'If I finish college at 6 PM, then I move for 10 minutes.',
    quietHourSlot: '2 PM to 4 PM',
    streakDays: 6,
    longestStreak: 6,
    totalActiveDays: 11,
    xp: 640,
    freezesRemaining: 2,
    freezeMonth: monthKey(now),
    missedDaysCount: 0,
    onboardingDone: false,
    musicVibe: 'pump',
    formChecks: 0,
  }
}

const at = (now: Date, daysAgo: number, hour = 18): string => {
  const d = addDays(now, -daysAgo)
  d.setHours(hour, 10, 0, 0)
  return d.toISOString()
}

export function seedSessions(now: Date): WorkoutSession[] {
  const plans: Array<[number, string[], string]> = [
    [1, ['quadriceps', 'glutes', 'abdominals'], 'Bodyweight_Squat'],
    [2, ['chest', 'triceps'], 'Incline_Push-Up'],
    [3, ['glutes', 'hamstrings'], 'Butt_Lift_Bridge'],
    [4, ['abdominals'], 'Dead_Bug'],
    [5, ['quadriceps'], 'Bodyweight_Squat'],
    [6, ['lower back'], 'Superman'],
    [9, ['chest'], 'Incline_Push-Up'],
    [11, ['quadriceps'], 'Bodyweight_Squat'],
    [13, ['abdominals'], 'Plank'],
    [16, ['glutes'], 'Butt_Lift_Bridge'],
    [18, ['shoulders'], 'Arm_Circles'],
  ]
  return plans.map(([ago, muscles, exerciseId], i) => ({
    id: `seed-${i}`,
    dateIso: at(now, ago),
    mode: 'flex',
    durationMin: 10,
    completedExercises: [{ exerciseId, setsDone: 2, repsOrSec: '10 reps', rpeEasyToHard: 2 }],
    musclesTrained: muscles,
    xpEarned: 50,
    raidContributionPct: 0,
    formLensUsed: false,
  }))
}

export function seedSquad(now: Date): SquadState {
  const members = [
    { id: 'me', name: 'Aarav', avatarInitials: 'AA', targetMin: 10, doneToday: false, streakDays: 6, lastSeenText: 'Not yet today', weekPoints: 0, musclesThisWeek: [] },
    { id: 'priya', name: 'Priya', avatarInitials: 'PR', targetMin: 30, doneToday: true, streakDays: 12, lastSeenText: 'Moved today', weekPoints: 100, musclesThisWeek: ['chest', 'biceps', 'quadriceps'] },
    { id: 'kabir', name: 'Kabir', avatarInitials: 'KA', targetMin: 45, doneToday: false, streakDays: 4, lastSeenText: 'Moved yesterday', weekPoints: 0, musclesThisWeek: ['upper-back', 'trapezius', 'triceps'] },
    { id: 'meera', name: 'Meera', avatarInitials: 'ME', targetMin: 15, doneToday: true, streakDays: 8, lastSeenText: 'Moved today', weekPoints: 67, musclesThisWeek: ['gluteal', 'hamstring', 'calves'] },
  ]
  const current = members.reduce((t, m) => t + m.weekPoints, 0)
  return {
    squadId: 'pune-6am',
    name: 'Pune 6AM Crew',
    inviteCode: 'PUNE6AM',
    members,
    activeRaid: {
      title: 'Defeat the Couch Goblin',
      weekLabel: 'This week',
      targetPoints: 2000,
      currentPoints: current,
      bossMaxHp: 2000,
      bossHpRemaining: 2000 - current,
      daysLeft: daysLeftInWeek(now),
    },
    feed: [
      { id: 'f1', memberId: 'priya', type: 'workout', text: 'Priya moved 30 min, +100 to the raid', timestampIso: at(now, 0, 7), reactions: 2 },
      { id: 'f2', memberId: 'meera', type: 'flex', text: 'Meera moved 10 min, +67 to the raid', timestampIso: at(now, 0, 8), reactions: 1 },
      { id: 'f3', memberId: 'kabir', type: 'freeze', text: 'Squad used a freeze token to cover Kabir', timestampIso: at(now, 3), reactions: 3 },
    ],
    nudgedAt: {},
    freezeTokens: 0,
    tokenDay: '',
  }
}
