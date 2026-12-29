import { createId } from '../lib/id'
import type { SquadState } from '../types/domain'

export const MIN_SHARE = 0.2
export const MAX_SHARE = 1.5
export const NUDGE_COOLDOWN_MS = 4 * 60 * 60 * 1000

/**
 * Interview edit #2: fair-effort formula. Each person is measured against their own target,
 * so a beginner's 10 minutes and a regular's 45 minutes are worth the same.
 */
export function effortShare(minutes: number, memberTargetMin: number): number {
  return Math.min(MAX_SHARE, Math.max(MIN_SHARE, minutes / memberTargetMin))
}

export const effortPoints = (minutes: number, targetMin: number): number =>
  Math.round(effortShare(minutes, targetMin) * 100)

export interface CheckInResult {
  squad: SquadState
  points: number
  raidDeltaPct: number
}

export function checkIn(
  squad: SquadState,
  memberId: string,
  minutes: number,
  mode: 'flex' | 'full',
  now: Date,
): CheckInResult {
  const member = squad.members.find((m) => m.id === memberId)
  if (!member) return { squad, points: 0, raidDeltaPct: 0 }
  // A second session the same day can only top up to the daily cap.
  const todayPrefix = now.toDateString()
  const already = squad.feed
    .filter((f) => f.memberId === memberId && (f.type === 'flex' || f.type === 'workout'))
    .filter((f) => new Date(f.timestampIso).toDateString() === todayPrefix)
    .reduce((sum, f) => sum + Number(f.text.match(/\+(\d+)/)?.[1] ?? 0), 0)
  const points = Math.min(effortPoints(minutes, member.targetMin), Math.max(0, MAX_SHARE * 100 - already))
  const raid = squad.activeRaid
  const currentPoints = raid.currentPoints + points
  return {
    points,
    raidDeltaPct: Math.round((points / raid.targetPoints) * 1000) / 10,
    squad: {
      ...squad,
      members: squad.members.map((m) =>
        m.id === memberId
          ? {
              ...m,
              doneToday: true,
              streakDays: m.doneToday ? m.streakDays : m.streakDays + 1,
              lastSeenText: 'Moved today',
              weekPoints: m.weekPoints + points,
            }
          : m,
      ),
      activeRaid: { ...raid, currentPoints, bossHpRemaining: Math.max(0, raid.bossMaxHp - currentPoints) },
      feed: [
        {
          id: createId(),
          memberId,
          type: mode === 'flex' ? ('flex' as const) : ('workout' as const),
          text: `${member.name} moved ${minutes} min, +${points} to the raid`,
          timestampIso: now.toISOString(),
          reactions: 0,
        },
        ...squad.feed,
      ].slice(0, 25),
    },
  }
}

export const MAX_TOKENS = 2

/** When everyone moves on the same day, the squad earns one shared freeze token. */
export function awardToken(squad: SquadState, today: string): SquadState {
  if (squad.tokenDay === today || squad.freezeTokens >= MAX_TOKENS || !squad.members.every((m) => m.doneToday)) return squad
  return { ...squad, tokenDay: today, freezeTokens: squad.freezeTokens + 1 }
}

export function canNudge(squad: SquadState, memberId: string, now: number): boolean {
  return now - (squad.nudgedAt[memberId] ?? 0) >= NUDGE_COOLDOWN_MS
}

export function nudge(squad: SquadState, memberId: string, fromName: string, now: Date): SquadState {
  const member = squad.members.find((m) => m.id === memberId)
  if (!member || !canNudge(squad, memberId, now.getTime())) return squad
  return {
    ...squad,
    nudgedAt: { ...squad.nudgedAt, [memberId]: now.getTime() },
    feed: [
      {
        id: createId(),
        memberId: 'me',
        type: 'nudge' as const,
        text: `${fromName} sent ${member.name} a "Spot me"`,
        timestampIso: now.toISOString(),
        reactions: 0,
      },
      ...squad.feed,
    ].slice(0, 25),
  }
}

