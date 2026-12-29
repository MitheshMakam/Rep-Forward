export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const monthKey = (d: Date): string => dayKey(d).slice(0, 7)

export function addDays(d: Date, n: number): Date {
  const copy = new Date(d)
  copy.setDate(copy.getDate() + n)
  return copy
}

export function daysBetween(fromKey: string, toKey: string): number {
  return Math.round((Date.parse(toKey + 'T00:00:00Z') - Date.parse(fromKey + 'T00:00:00Z')) / 86_400_000)
}

/** Monday of the week, used for weekly raid rollover. */
export function weekKey(d: Date): string {
  return dayKey(addDays(d, -((d.getDay() + 6) % 7)))
}

export const daysLeftInWeek = (d: Date): number => 7 - ((d.getDay() + 6) % 7)

export const niceDate = (d: Date): string =>
  new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
