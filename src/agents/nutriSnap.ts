import { createId } from '../lib/id'
import raw from '../data/indianFoods.json'
import type { BalanceTag, FoodItem, MealEntry } from '../types/domain'

export const FOODS = raw as FoodItem[]

const WORDS: Record<string, number> = {
  half: 0.5, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  ek: 1, do: 2, teen: 3, char: 4, aadha: 0.5,
}
const PORTION: Record<string, number> = { small: 0.7, large: 1.4, big: 1.4 }
const ALIASES = FOODS.flatMap((f) => f.aliases.map((alias) => ({ alias, food: f }))).sort(
  (a, b) => b.alias.length - a.alias.length,
)

export interface Match {
  food: FoodItem
  quantity: number
}

/** Longest-alias-first matching with a simple quantity read from the words just before. */
export function parseMeal(input: string): Match[] {
  let rest = ' ' + input.toLowerCase().replace(/[-,.&+/]/g, ' ').replace(/\s+/g, ' ') + ' '
  const found: Array<Match & { at: number }> = []
  for (const { alias, food } of ALIASES) {
    const needle = ' ' + alias.replace(/-/g, ' ') + ' '
    let at = rest.indexOf(needle)
    while (at !== -1) {
      const before = rest.slice(0, at).trim().split(' ').slice(-3)
      let quantity = 1
      let portion = 1
      for (let i = before.length - 1; i >= 0; i--) {
        const word = before[i]
        if (PORTION[word]) portion = PORTION[word]
        else if (/^\d+(\.\d+)?$/.test(word)) { quantity = Number(word); break }
        else if (word in WORDS) { quantity = WORDS[word]; break }
        else if (!['katori', 'bowl', 'plate', 'cup', 'glass', 'of', 'piece', 'pieces'].includes(word)) break
      }
      // "2 idli" means two pieces, and one listed portion already holds two.
      if ((food.id === 'idli' && /\d|two|three|four/.test(before.join(' '))) || (food.id === 'omelette' && before.includes('egg'))) quantity /= 2
      found.push({ food, quantity: Math.min(10, quantity) * portion, at })
      // Blank the matched alias so shorter aliases cannot match it again.
      rest = rest.slice(0, at + 1) + '#'.repeat(needle.length - 2) + rest.slice(at + needle.length - 1)
      at = rest.indexOf(needle)
    }
  }
  return found.sort((a, b) => a.at - b.at).map(({ food, quantity }) => ({ food, quantity }))
}

export function balanceTag(protein: number, carbs: number, kcal: number): BalanceTag {
  if (kcal < 120) return 'light'
  if ((protein * 4) / kcal >= 0.2) return 'protein-forward'
  if ((carbs * 4) / kcal >= 0.65) return 'carb-heavy'
  return 'balanced'
}

export function buildMeal(rawInput: string, matches: Match[], source: MealEntry['source'], now: Date): MealEntry {
  const sum = (pick: (f: FoodItem) => number[], i: number) =>
    Math.round(matches.reduce((t, m) => t + pick(m.food)[i] * m.quantity, 0))
  const mid = (pick: (f: FoodItem) => number[]) => (sum(pick, 0) + sum(pick, 1)) / 2
  return {
    id: createId(),
    dateIso: now.toISOString(),
    rawInput,
    matchedFoodIds: matches.map((m) => m.food.id),
    proteinBandG: [sum((f) => f.proteinBandG, 0), sum((f) => f.proteinBandG, 1)],
    energyBandKcal: [sum((f) => f.kcalBand, 0), sum((f) => f.kcalBand, 1)],
    balanceTag: balanceTag(mid((f) => f.proteinBandG), mid((f) => f.carbBandG), mid((f) => f.kcalBand)),
    source,
  }
}

export function mealTip(tag: BalanceTag): string {
  switch (tag) {
    case 'protein-forward': return 'Good protein on this plate. Add a fruit or vegetables if you like.'
    case 'carb-heavy': return 'Try adding dal, curd, egg, paneer or roasted chana for more protein.'
    case 'light': return 'A light bite. A proper meal later will help you recover.'
    default: return 'A balanced plate. Keep enjoying food you know.'
  }
}

/** 0 to 100, against a gentle daily marker of 60 g. It only ever fills up. */
export function proteinScore(meals: MealEntry[]): number {
  const mid = meals.reduce((t, m) => t + (m.proteinBandG[0] + m.proteinBandG[1]) / 2, 0)
  return Math.min(100, Math.round((mid / 60) * 100))
}

