import { createId } from '../lib/id'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { del, get as idbGet, set as idbSet } from 'idb-keyval'
import { buildPlan, exerciseById, FLEX_MINUTES, swapMove, type Plan } from '../agents/coachNova'
import { comeback, MAX_FREEZES, type ComebackResult } from '../agents/comebackKai'
import { makeLog } from '../agents/orchestrator'
import { awardToken, checkIn, nudge } from '../agents/squadPulse'
import { seedProfile, seedSessions, seedSquad } from '../data/demoSeed'
import { addDays, dayKey, daysBetween, daysLeftInWeek, monthKey, weekKey } from '../lib/date'
import type { AgentDecisionLog } from '../types/agents'
import type { CompletedExercise, MealEntry, SquadState, Tab, UserProfile, WorkoutSession } from '../types/domain'

export interface ActiveSession {
  plan: Plan
  index: number
  setsDone: number[]
  elapsedSec: number
  running: boolean
  formLensUsed: boolean
}

export interface Summary {
  minutes: number
  points: number
  streak: number
  xp: number
  muscles: string[]
  counted: boolean
}

export type ArcadeChoice = 'handgrip' | 'shaker' | 'bag' | 'belt'
export interface ArcadeTicket {
  id: string
  day: number
  choice: ArcadeChoice
  createdAt: string
}
export interface ArcadeData {
  prompted: string[]
  ticket: ArcadeTicket | null
}
export interface ArcadeNotice {
  day: number
  kind: 'near' | 'unlocked' | 'preview'
}

export type Sheet = null | 'onboarding' | 'profile' | 'rest' | 'formlens' | 'story' | 'credits' | 'arcade'

interface Data {
  profile: UserProfile
  sessions: WorkoutSession[]
  squad: SquadState
  meals: MealEntry[]
  water: number
  logs: AgentDecisionLog[]
  lastActiveDay: string
  lastCheckedDay: string
  todayKey: string
  weekOf: string
  minutesChoice: number
  planSeed: number
  active: ActiveSession | null
  arcade: ArcadeData
  arcadeNotice: ArcadeNotice | null
}

interface Actions {
  tab: Tab
  sheet: Sheet
  toast: string | null
  kai: ComebackResult | null
  summary: Summary | null
  hydrated: boolean
  arcadeNotice: ArcadeNotice | null
  setTab: (t: Tab) => void
  openSheet: (s: Sheet) => void
  notify: (msg: string) => void
  dismissKai: () => void
  dismissSummary: () => void
  updateProfile: (p: Partial<UserProfile>) => void
  setMinutes: (m: number) => void
  dailyCheck: () => void
  startSession: (minutes?: number) => void
  toggleTimer: () => void
  tick: () => void
  logSet: () => void
  goTo: (index: number) => void
  swapCurrent: () => void
  finishSession: (rpe: CompletedExercise['rpeEasyToHard']) => void
  cancelSession: () => void
  markFormLens: () => void
  nudgeMember: (id: string) => void
  kudos: (feedId: string) => void
  addMeal: (m: MealEntry) => void
  removeMeal: (id: string) => void
  addWater: (delta: number) => void
  addLog: (l: AgentDecisionLog) => void
  simulateMissedDay: () => void
  simulateCheckIn: () => void
  toggleFlex: () => void
  resetDemo: () => void
  dismissArcadeNotice: () => void
  previewArcadeNotice: () => void
  setDemoActiveDays: (days: number) => void
  joinArcadePilot: (day: number, choice: ArcadeChoice) => ArcadeTicket
}

export type AppState = Data & Actions

function freshData(): Data {
  const now = new Date()
  return {
    profile: seedProfile(now),
    sessions: seedSessions(now),
    squad: seedSquad(now),
    meals: [],
    water: 2,
    logs: [makeLog('Orchestrator', 'app_open', 'Demo squad seeded', 'Today screen ready', 'No sign-in needed; all state stays in this browser.')],
    lastActiveDay: dayKey(addDays(now, -1)),
    lastCheckedDay: dayKey(now),
    todayKey: dayKey(now),
    weekOf: weekKey(now),
    minutesChoice: FLEX_MINUTES,
    planSeed: 0,
    active: null,
    arcade: { prompted: [], ticket: null },
    arcadeNotice: null,
  }
}

const DROP_DAYS = [7, 30, 70, 100, 150]

function findArcadeNotice(before: number, after: number, prompted: string[]): ArcadeNotice | null {
  let crossed: number | null = null
  for (const day of DROP_DAYS) {
    if (before < day && after >= day && !prompted.includes('unlock-' + day)) crossed = day
  }
  if (crossed !== null) return { day: crossed, kind: 'unlocked' }
  const near = DROP_DAYS.find((day) => day > after && day - after <= 3 && !prompted.includes('near-' + day))
  return near === undefined ? null : { day: near, kind: 'near' }
}

function markArcadePrompt(arcade: ArcadeData, notice: ArcadeNotice | null): ArcadeData {
  if (!notice || notice.kind === 'preview') return arcade
  const key = notice.kind + '-' + notice.day
  return arcade.prompted.includes(key) ? arcade : { ...arcade, prompted: [...arcade.prompted, key] }
}

// IndexedDB with a localStorage fallback for private windows and file:// previews.
const storage: StateStorage = {
  getItem: async (k) => {
    try { return (await idbGet<string>(k)) ?? null } catch { try { return localStorage.getItem(k) } catch { return null } }
  },
  setItem: async (k, v) => {
    try { await idbSet(k, v) } catch { try { localStorage.setItem(k, v) } catch { /* memory only */ } }
  },
  removeItem: async (k) => {
    try { await del(k) } catch { try { localStorage.removeItem(k) } catch { /* memory only */ } }
  },
}

export const planFor = (s: Pick<Data, 'profile' | 'sessions' | 'planSeed'>, minutes: number): Plan =>
  buildPlan({
    goal: s.profile.goal,
    setting: s.profile.setting,
    comfortLevel: s.profile.comfortLevel,
    minutes,
    recentMuscles: s.sessions
      .filter((x) => Date.now() - Date.parse(x.dateIso) < 36 * 3600_000)
      .flatMap((x) => x.musclesTrained),
    seed: s.planSeed,
  })

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...freshData(),
      tab: 'today',
      sheet: null,
      toast: null,
      kai: null,
      summary: null,
      hydrated: false,
      arcadeNotice: null,

      setTab: (tab) => set({ tab, sheet: null }),
      openSheet: (sheet) => set({ sheet }),
      notify: (toast) => {
        set({ toast })
        setTimeout(() => { if (get().toast === toast) set({ toast: null }) }, 3200)
      },
      dismissKai: () => set({ kai: null }),
      dismissSummary: () => set({ summary: null }),
      dismissArcadeNotice: () => set({ arcadeNotice: null }),
      previewArcadeNotice: () => set({ arcadeNotice: { day: 150, kind: 'preview' } }),
      setDemoActiveDays: (days) => {
        const s = get()
        const total = Math.max(0, Math.floor(days))
        const notice = findArcadeNotice(s.profile.totalActiveDays, total, s.arcade.prompted)
        set({
          profile: { ...s.profile, totalActiveDays: total },
          arcade: markArcadePrompt(s.arcade, notice),
          arcadeNotice: notice ?? s.arcadeNotice,
        })
      },
      joinArcadePilot: (day, choice) => {
        const s = get()
        if (s.arcade.ticket) return s.arcade.ticket
        const ticket: ArcadeTicket = {
          id: 'REP-' + day + '-DEMO-' + String(s.arcade.prompted.length + 1).padStart(3, '0'),
          day,
          choice,
          createdAt: new Date().toISOString(),
        }
        set({ arcade: { ...s.arcade, ticket } })
        return ticket
      },
      updateProfile: (p) =>
        set((s) => ({
          profile: { ...s.profile, ...p },
          squad: {
            ...s.squad,
            members: s.squad.members.map((m) =>
              m.id === 'me'
                ? { ...m, name: p.displayName ?? m.name, targetMin: p.targetMinutesPerDay ?? m.targetMin }
                : m,
            ),
          },
        })),
      setMinutes: (minutesChoice) => set({ minutesChoice }),

      dailyCheck: () => {
        const now = new Date()
        const today = dayKey(now)
        const s = get()
        let { profile, squad } = s
        if (profile.freezeMonth !== monthKey(now)) {
          profile = { ...profile, freezesRemaining: MAX_FREEZES, freezeMonth: monthKey(now) }
        }
        if (s.weekOf !== weekKey(now)) {
          squad = {
            ...squad,
            members: squad.members.map((m) => ({ ...m, weekPoints: 0, musclesThisWeek: [] })),
            activeRaid: { ...squad.activeRaid, currentPoints: 0, bossHpRemaining: squad.activeRaid.bossMaxHp },
          }
        }
        if (s.todayKey !== today) {
          squad = {
            ...squad,
            members: squad.members.map((m) => ({ ...m, doneToday: false, lastSeenText: m.doneToday ? 'Moved yesterday' : m.lastSeenText })),
          }
        }
        squad = { ...squad, activeRaid: { ...squad.activeRaid, daysLeft: daysLeftInWeek(now) } }
        const patch: Partial<AppState> = { profile, squad, todayKey: today, weekOf: weekKey(now), lastCheckedDay: today }
        const missed = daysBetween(s.lastActiveDay, today) - 1
        if (missed >= 1 && (profile.streakDays > 0)) {
          const result = comeback({
            streakCount: profile.streakDays,
            freezesRemaining: profile.freezesRemaining + squad.freezeTokens,
            missedDays: missed,
            ifThenAnchor: profile.ifThenAnchor,
          })
          // Personal freezes are spent first, then shared squad tokens.
          const fromOwn = Math.min(result.freezesUsed, profile.freezesRemaining)
          const fromSquad = result.freezesUsed - fromOwn
          result.freezesRemaining = profile.freezesRemaining - fromOwn + squad.freezeTokens - fromSquad
          patch.profile = {
            ...profile,
            freezesRemaining: profile.freezesRemaining - fromOwn,
            streakDays: result.streakAfter,
            missedDaysCount: profile.missedDaysCount + missed,
          }
          patch.kai = result
          // Missed days are now settled; treat yesterday as covered so they are not charged twice.
          patch.lastActiveDay = dayKey(addDays(now, -1))
          patch.squad = { ...squad, freezeTokens: squad.freezeTokens - fromSquad, members: squad.members.map((m) => (m.id === 'me' ? { ...m, streakDays: result.streakAfter } : m)) }
          patch.logs = [
            makeLog('Comeback Kai', 'missed_day', `${missed} day(s) missed`, result.headline, result.reasoning),
            ...s.logs,
          ].slice(0, 30)
        }
        set(patch)
      },

      startSession: (minutes) => {
        const s = get()
        if (s.active) return set({ tab: 'train', sheet: null })
        const plan = planFor(s, minutes ?? s.minutesChoice)
        set({
          tab: 'train',
          sheet: null,
          kai: null,
          active: { plan, index: 0, setsDone: plan.items.map(() => 0), elapsedSec: 0, running: true, formLensUsed: false },
          logs: [makeLog('Coach Nova', 'session_start', `${plan.minutes} min, ${s.profile.setting}`, plan.title, plan.why), ...s.logs].slice(0, 30),
        })
      },
      toggleTimer: () => set((s) => (s.active ? { active: { ...s.active, running: !s.active.running } } : {})),
      tick: () => set((s) => (s.active?.running ? { active: { ...s.active, elapsedSec: s.active.elapsedSec + 1 } } : {})),
      logSet: () =>
        set((s) => {
          const a = s.active
          if (!a) return {}
          const setsDone = [...a.setsDone]
          setsDone[a.index] = Math.min(a.plan.items[a.index].sets, setsDone[a.index] + 1)
          const moveDone = setsDone[a.index] >= a.plan.items[a.index].sets
          const next = setsDone.findIndex((n, i) => n < a.plan.items[i].sets)
          return { active: { ...a, setsDone, index: moveDone && next !== -1 ? next : a.index } }
        }),
      goTo: (index) => set((s) => (s.active ? { active: { ...s.active, index } } : {})),
      swapCurrent: () => {
        const s = get()
        const a = s.active
        const items = a ? a.plan.items : null
        if (!a || !items) return
        const next = swapMove(items[a.index].exerciseId, s.profile.setting, items.map((i) => i.exerciseId))
        if (!next) return get().notify('No other move fits your equipment for this pattern.')
        set({
          active: {
            ...a,
            plan: { ...a.plan, items: items.map((it, i) => (i === a.index ? { ...it, exerciseId: next.id, reps: next.defaultRepsOrSec } : it)) },
            setsDone: a.setsDone.map((n, i) => (i === a.index ? 0 : n)),
          },
        })
      },
      finishSession: (rpe) => {
        const s = get()
        const a = s.active
        if (!a) return
        const done = a.setsDone.reduce((t, n) => t + n, 0)
        if (!done) return get().notify('Log at least one set first.')
        const now = new Date()
        const minutes = Math.max(1, Math.round(a.elapsedSec / 60))
        const counted = minutes >= Math.min(5, FLEX_MINUTES)
        const completed: CompletedExercise[] = a.plan.items
          .map((it, i) => ({ exerciseId: it.exerciseId, setsDone: a.setsDone[i], repsOrSec: it.reps, rpeEasyToHard: rpe }))
          .filter((c) => c.setsDone > 0)
        const muscles = [...new Set(completed.flatMap((c) => exerciseById(c.exerciseId)?.primaryMuscles ?? []))]
        const xp = done * 10 + (counted ? 20 : 0)
        const firstToday = counted && s.lastActiveDay !== dayKey(now)
        const activeDaysAfter = s.profile.totalActiveDays + (firstToday ? 1 : 0)
        const arcadeNotice = firstToday ? findArcadeNotice(s.profile.totalActiveDays, activeDaysAfter, s.arcade.prompted) : null
        const streak = s.profile.streakDays + (firstToday ? 1 : 0)
        const result = checkIn(s.squad, 'me', minutes, a.plan.mode, now)
        const squad = awardToken({
          ...result.squad,
          members: result.squad.members.map((m) =>
            m.id === 'me' ? { ...m, streakDays: streak, doneToday: counted || s.squad.members.some((x) => x.id === 'me' && x.doneToday) } : m,
          ),
        }, dayKey(now))
        const session: WorkoutSession = {
          id: createId(), dateIso: now.toISOString(), mode: a.plan.mode, durationMin: minutes,
          completedExercises: completed, musclesTrained: muscles, xpEarned: xp,
          raidContributionPct: result.raidDeltaPct, formLensUsed: a.formLensUsed,
        }
        set({
          active: null,
          sessions: [session, ...s.sessions],
          arcade: markArcadePrompt(s.arcade, arcadeNotice),
          arcadeNotice: arcadeNotice ?? s.arcadeNotice,
          squad,
          lastActiveDay: counted ? dayKey(now) : s.lastActiveDay,
          planSeed: s.planSeed + 1,
          profile: {
            ...s.profile,
            xp: s.profile.xp + xp,
            streakDays: streak,
            longestStreak: Math.max(s.profile.longestStreak, streak),
            totalActiveDays: activeDaysAfter,
          },
          summary: { minutes, points: result.points, streak, xp, muscles, counted },
          logs: [
            makeLog('Squad Pulse', 'workout_complete', `${minutes} min`, `+${result.points} raid points`, `Effort is measured against your own ${s.profile.targetMinutesPerDay}-minute target, capped at 150 points a day.`),
            ...s.logs,
          ].slice(0, 30),
        })
      },
      cancelSession: () => set({ active: null }),
      markFormLens: () =>
        set((s) => ({
          profile: { ...s.profile, formChecks: s.profile.formChecks + 1 },
          active: s.active ? { ...s.active, formLensUsed: true } : null,
        })),
      nudgeMember: (id) => {
        const s = get()
        const squad = nudge(s.squad, id, s.profile.displayName, new Date())
        if (squad === s.squad) return get().notify('Already nudged. You can nudge again in a few hours.')
        set({ squad })
        get().notify('"Spot me" added to the squad feed')
      },
      kudos: (feedId) =>
        set((s) => ({ squad: { ...s.squad, feed: s.squad.feed.map((f) => (f.id === feedId ? { ...f, reactions: f.reactions + 1 } : f)) } })),
      addMeal: (m) =>
        set((s) => ({
          meals: [m, ...s.meals].slice(0, 100),
          logs: [makeLog('NutriSnap', 'meal_logged', m.rawInput.slice(0, 60), `${m.proteinBandG[0]} to ${m.proteinBandG[1]} g protein`, 'Matched against the local table of approximate Indian portions.'), ...s.logs].slice(0, 30),
        })),
      removeMeal: (id) => set((s) => ({ meals: s.meals.filter((m) => m.id !== id) })),
      addWater: (d) => set((s) => ({ water: Math.max(0, Math.min(12, s.water + d)) })),
      addLog: (l) => set((s) => ({ logs: [l, ...s.logs].slice(0, 30) })),

      simulateMissedDay: () => {
        const s = get()
        const now = new Date()
        // Pretend the last active day was one day before "yesterday".
        set({
          tab: 'today',
          sheet: null,
          summary: null,
          active: null,
          lastActiveDay: dayKey(addDays(now, -2)),
          squad: { ...s.squad, members: s.squad.members.map((m) => (m.id === 'me' ? { ...m, doneToday: false, lastSeenText: 'Not yet today' } : m)) },
        })
        if (s.profile.streakDays === 0) set({ profile: { ...s.profile, streakDays: 1 } })
        get().dailyCheck()
      },
      simulateCheckIn: () => {
        const s = get()
        const waiting = s.squad.members.find((m) => m.id !== 'me' && !m.doneToday) ?? s.squad.members[1]
        const result = checkIn(s.squad, waiting.id, waiting.targetMin, waiting.targetMin <= FLEX_MINUTES ? 'flex' : 'full', new Date())
        const squad = awardToken(result.squad, dayKey(new Date()))
        set({ squad })
        if (squad.freezeTokens > s.squad.freezeTokens) return get().notify('Everyone moved today. Squad freeze token earned.')
        get().notify(result.points ? `${waiting.name} checked in: +${result.points}` : `${waiting.name} is already at today's cap`)
      },
      toggleFlex: () => set((s) => ({ minutesChoice: s.minutesChoice <= FLEX_MINUTES ? 25 : FLEX_MINUTES })),
      resetDemo: () => {
        set({ ...freshData(), tab: 'today', sheet: null, kai: null, summary: null, arcadeNotice: null })
        get().notify('Demo data reset')
      },
    }),
    {
      name: 'repforward-v2',
      storage: createJSONStorage(() => storage),
      partialize: (s): Data => ({
        profile: s.profile, sessions: s.sessions, squad: s.squad, meals: s.meals, water: s.water, logs: s.logs,
        lastActiveDay: s.lastActiveDay, lastCheckedDay: s.lastCheckedDay, todayKey: s.todayKey, weekOf: s.weekOf,
        minutesChoice: s.minutesChoice, planSeed: s.planSeed,
        active: s.active ? { ...s.active, running: false } : null,
        arcade: s.arcade,
        arcadeNotice: s.arcadeNotice,
      }),
      onRehydrateStorage: () => () => {
        queueMicrotask(() => {
          const s = useAppStore.getState()
          if (s.todayKey !== dayKey(new Date())) useAppStore.setState({ water: 0 })
          s.dailyCheck()
          useAppStore.setState({ hydrated: true })
        })
      },
    },
  ),
)

