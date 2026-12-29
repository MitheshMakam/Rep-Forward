import { describe, expect, it } from 'vitest'
import { buildPlan, exerciseById, FLEX_MINUTES, swapMove } from '../src/agents/coachNova'
import { comeback } from '../src/agents/comebackKai'
import { analyzeFrame, demoPose, initialRepState, type Move } from '../src/agents/formLens'
import { buildMeal, parseMeal } from '../src/agents/nutriSnap'
import { classify } from '../src/agents/orchestrator'
import { guard } from '../src/agents/safetyGuard'
import { awardToken, canNudge, checkIn, effortShare, nudge } from '../src/agents/squadPulse'
import { seedSquad } from '../src/data/demoSeed'

describe('Coach Nova', () => {
  it('builds a 3-move home Flex Rep with no equipment', () => {
    const plan = buildPlan({ setting: 'home', comfortLevel: 'brand_new', minutes: FLEX_MINUTES, recentMuscles: [], seed: 0 })
    expect(plan.mode).toBe('flex')
    expect(plan.items).toHaveLength(3)
    expect(plan.items.every((i) => exerciseById(i.exerciseId)!.equipment === 'body only')).toBe(true)
  })
  it('builds 3 to 6 moves for every setting and length', () => {
    for (const setting of ['home', 'minimal', 'gym'] as const)
      for (const minutes of [5, 10, 25, 40]) {
        const n = buildPlan({ setting, comfortLevel: 'returning', minutes, recentMuscles: [], seed: 3 }).items.length
        expect(n).toBeGreaterThanOrEqual(3)
        expect(n).toBeLessThanOrEqual(6)
      }
  })
  it('swaps to the same movement pattern', () => {
    expect(swapMove('Bodyweight_Squat', 'gym', [])!.pattern).toBe('squat')
  })
})

describe('Comeback Kai', () => {
  const base = { streakCount: 6, ifThenAnchor: 'x' }
  it('spends a freeze and keeps the streak', () => {
    const r = comeback({ ...base, freezesRemaining: 2, missedDays: 1 })
    expect([r.outcome, r.streakAfter, r.freezesRemaining]).toEqual(['protected', 6, 1])
  })
  it('gives a fresh start without burning freezes it cannot use', () => {
    const r = comeback({ ...base, freezesRemaining: 1, missedDays: 4 })
    expect([r.outcome, r.streakAfter, r.freezesRemaining]).toEqual(['fresh_start', 0, 1])
  })
})

describe('Squad Pulse', () => {
  it('scores a beginner and a regular equally when each hits their target', () => {
    expect(effortShare(10, 10)).toBe(effortShare(45, 45))
    expect(effortShare(1, 45)).toBe(0.2)
    expect(effortShare(90, 10)).toBe(1.5)
  })
  it('lowers boss HP and caps one day at 150', () => {
    const now = new Date()
    const start = seedSquad(now)
    const one = checkIn(start, 'me', 10, 'flex', now)
    expect(one.squad.activeRaid.bossHpRemaining).toBe(start.activeRaid.bossHpRemaining - 100)
    const two = checkIn(one.squad, 'me', 40, 'full', now)
    expect(two.points).toBe(50)
  })
  it('awards one squad token per day only when everyone moved', () => {
    const squad = seedSquad(new Date())
    expect(awardToken(squad, 'd').freezeTokens).toBe(0)
    const all = { ...squad, members: squad.members.map((m) => ({ ...m, doneToday: true })) }
    const once = awardToken(all, 'd')
    expect([once.freezeTokens, awardToken(once, 'd').freezeTokens]).toEqual([1, 1])
  })
  it('applies a nudge cooldown', () => {
    const now = new Date()
    const after = nudge(seedSquad(now), 'kabir', 'Aarav', now)
    expect(canNudge(after, 'kabir', now.getTime())).toBe(false)
  })
})

describe('NutriSnap', () => {
  it('reads quantities and Hindi food words', () => {
    expect(parseMeal('2 roti, dal and a katori curd').map((m) => [m.food.id, m.quantity])).toEqual([['roti', 2], ['dal', 1], ['curd', 1]])
  })
  it('prefers the longest dish name', () => {
    expect(parseMeal('idli sambar').map((m) => m.food.id)).toEqual(['idli-sambar'])
    expect(parseMeal('paneer bhurji').map((m) => m.food.id)).toEqual(['paneer-bhurji'])
  })
  it('returns a protein band', () => {
    const meal = buildMeal('2 eggs', parseMeal('2 eggs'), 'text', new Date())
    expect(meal.proteinBandG).toEqual([12, 14])
  })
})

describe('Safety and routing', () => {
  it('rewrites shame language and blocks medical and crash-diet text', () => {
    expect(guard('You failed, no excuses').text).not.toMatch(/failed|excuses/i)
    expect(guard('This cures diabetes').flags).toContain('medical-claim')
    expect(guard('Eat 800 kcal per day').flags).toContain('extreme-diet')
  })
  it('routes the demo prompts to the right agent', () => {
    expect(classify('I only have 10 mins')).toBe('plan')
    expect(classify("I'm scared of the squat rack")).toBe('fear')
    expect(classify('I missed 2 days')).toBe('comeback')
    expect(classify('Quick hostel protein meal')).toBe('nutrition')
    expect(classify('my knee hurts when I squat')).toBe('pain')
  })
})

describe('FormLens', () => {
  it.each(['squat', 'pushup', 'hinge'] as Move[])('counts reps on the demo %s', (move) => {
    let state = initialRepState()
    for (let t = 0; t < Math.PI * 3; t += 1 / 30) state = analyzeFrame(move, demoPose(move, t), state).state
    expect(state.repCount).toBeGreaterThanOrEqual(2)
  })
})
