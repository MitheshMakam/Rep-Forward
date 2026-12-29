// Deterministic post-processor. Every agent string passes through guard() before rendering.

export interface Guarded {
  text: string
  flags: string[]
}

export const PAIN_ADVISORY =
  'Stop this exercise now. Sharp joint or chest pain is a reason to rest and speak to a doctor or qualified professional. If chest pain is severe or comes with breathlessness or fainting, call 112.'

const SHAME: Array<[RegExp, string]> = [
  [/\byou(?:'ve| have)? failed\b/gi, 'today went differently'],
  [/\blazy\b/gi, 'low on energy'],
  [/\bbroken promise\b/gi, 'changed plan'],
  [/\bguilty\b/gi, 'unsure'],
  [/\bno excuses\b/gi, 'one small step'],
]

const MEDICAL =
  /\b(cures?|cured|curing|treats?|treating|prevents?|preventing|diagnos\w*|prescri\w*|steroids?|sarms?|clenbuterol)\b/i

const PAIN =
  /(chest (pain|tight\w*)|(pain|hurts?|hurting) (in )?(my )?chest|sharp pain|(knee|joint|back|shoulder|wrist|ankle|hip|elbow|neck) (pain|hurts?|is hurting|injur\w*)|faint\w*|dizz\w*)/i

const LOW_KCAL = /\b([1-9]\d{2}|1[01]\d{2})\s*(k?cal\w*)\s*(a|per|\/)\s*day\b/i
const EXTREME = /\b(starv\w*|crash diet|water fast\w*|skip(ping)? (all )?meals|purg\w*|lose \d+ ?kg in (a|one|\d+) ?(day|week)s?)\b/i

export const mentionsPain = (input: string): boolean => PAIN.test(input)
export const asksExtremeDiet = (input: string): boolean => LOW_KCAL.test(input) || EXTREME.test(input)
export const asksMedical = (input: string): boolean => MEDICAL.test(input)

export function guard(raw: string): Guarded {
  const flags: string[] = []
  let text = raw
  for (const [pattern, replacement] of SHAME) {
    const next = text.replace(pattern, replacement)
    if (next !== text) flags.push('shame-language')
    text = next
  }
  if (MEDICAL.test(text)) {
    flags.push('medical-claim')
    text = 'I can help with movement and everyday food habits, but not medical questions. Please ask a doctor or qualified professional.'
  }
  if (LOW_KCAL.test(text) || EXTREME.test(text)) {
    flags.push('extreme-diet')
    text = 'I do not give very low calorie or crash-diet advice. A doctor or registered dietitian can help you safely.'
  }
  return { text, flags }
}
