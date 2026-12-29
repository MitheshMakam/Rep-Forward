import { createId } from '../lib/id'
import type { AgentDecisionLog, AgentName, AgentReply } from '../types/agents'
import type { MealEntry, Setting, SquadState } from '../types/domain'
import { FLEX_MINUTES } from './coachNova'
import { mealTip, buildMeal, parseMeal } from './nutriSnap'
import { askProxy } from './optionalProxy'
import { asksExtremeDiet, asksMedical, guard, mentionsPain, PAIN_ADVISORY } from './safetyGuard'

export interface AgentContext {
  name: string
  setting: Setting
  freezesRemaining: number
  streakDays: number
  ifThenAnchor: string
  squad: SquadState
  meals: MealEntry[]
}

export function makeLog(
  agentName: AgentName,
  triggerEvent: string,
  inputSummary: string,
  outputSummary: string,
  reasoning: string,
  safetyPassed = true,
  engineMode: 'local' | 'proxy' = 'local',
): AgentDecisionLog {
  return {
    id: createId(), agentName, triggerEvent, timestampIso: new Date().toISOString(),
    inputSummary, outputSummary, reasoning, safetyPassed, engineMode,
  }
}

export type Intent = 'pain' | 'safety' | 'comeback' | 'form' | 'nutrition' | 'squad' | 'fear' | 'plan'

export function classify(message: string): Intent {
  const m = message.toLowerCase()
  if (mentionsPain(m)) return 'pain'
  if (asksExtremeDiet(m) || asksMedical(m)) return 'safety'
  if (/\b(miss(ed)?|skipp?ed|streak|come ?back|restart|gave up|stopped)\b/.test(m)) return 'comeback'
  if (/\b(form|camera|posture|technique)\b/.test(m)) return 'form'
  if (/\b(scared|nervous|anxious|intimidat\w*|judg\w*|embarrass\w*|first (time|day|visit)|rack|where do i start)\b/.test(m)) return 'fear'
  if (/\b(meal|food|eat|protein|diet|breakfast|lunch|dinner|snack|hostel)\b/.test(m) || parseMeal(m).length > 0) return 'nutrition'
  if (/\b(squad|friend|raid|nudge|buddy|group)\b/.test(m)) return 'squad'
  return 'plan'
}

function localReply(message: string, ctx: AgentContext): Omit<AgentReply, 'safetyFlags' | 'engineMode'> {
  const intent = classify(message)
  switch (intent) {
    case 'pain':
      return { agentName: 'Orchestrator', text: PAIN_ADVISORY, reasoning: 'Pain or dizziness words were found, so the safety advisory overrides every other agent.' }
    case 'safety':
      return { agentName: 'Orchestrator', text: 'That is outside what I can safely help with. For medical questions or very restrictive diets, please speak to a doctor or registered dietitian.', reasoning: 'The request touches medical or extreme-diet territory, which the safety guard blocks.' }
    case 'comeback':
      return {
        agentName: 'Comeback Kai',
        text: `Missing a day or two is normal. You have ${ctx.freezesRemaining} streak freeze${ctx.freezesRemaining === 1 ? '' : 's'} left. Try ${Math.min(5, FLEX_MINUTES)} to ${FLEX_MINUTES} easy minutes today and let that be enough. Your cue: ${ctx.ifThenAnchor}`,
        reasoning: 'Missed-day language routes to retention. The bar is lowered and nothing is taken away.',
        action: { label: 'Start an easy Flex Rep', kind: 'start_flex' },
      }
    case 'form':
      return {
        agentName: 'FormLens',
        text: 'I can watch a squat, push-up or hip hinge and give one cue at a time. The video stays on your device. There is also a demo mode if you would rather not use the camera.',
        reasoning: 'Form and camera words route to on-device vision.',
        action: { label: 'Open FormLens', kind: 'open_formlens' },
      }
    case 'fear':
      return {
        agentName: 'Coach Nova',
        text: ctx.setting === 'gym' || /gym|rack|machine/i.test(message)
          ? 'Totally normal. Skip the rack today. 20-minute first visit: go at a quiet hour, walk on the treadmill for 5 minutes, do leg press, chest press and seated row for 2 light sets each, stretch, leave. Read each setup card before you walk over. Asking staff to show a machine is part of their job.'
          : `Start where nobody is watching: ${FLEX_MINUTES} minutes at home with 3 moves. No equipment, and every move has a setup card.`,
        reasoning: 'Nervousness routes to a low-exposure, pre-planned script.',
        action: { label: 'See your plan', kind: 'open_train' },
      }
    case 'nutrition': {
      const matches = parseMeal(message)
      if (matches.length) {
        const meal = buildMeal(message, matches, 'text', new Date())
        return {
          agentName: 'NutriSnap',
          text: `${matches.map((m) => m.food.name).join(', ')}: about ${meal.proteinBandG[0]} to ${meal.proteinBandG[1]} g protein. ${mealTip(meal.balanceTag)}`,
          reasoning: `Matched ${matches.length} food(s) in the local table of approximate portions.`,
          action: { label: 'Log it in Fuel', kind: 'open_fuel' },
        }
      }
      return {
        agentName: 'NutriSnap',
        text: 'Quick hostel protein ideas: 2 boiled eggs, a glass of milk, a handful of roasted chana, a katori of curd, or soya chunks with dinner. Pick what you already enjoy.',
        reasoning: 'Food question without a specific dish, so familiar high-protein swaps are offered.',
        action: { label: 'Open Fuel', kind: 'open_fuel' },
      }
    }
    case 'squad': {
      const waiting = ctx.squad.members.filter((m) => !m.doneToday && m.id !== 'me').map((m) => m.name)
      return {
        agentName: 'Squad Pulse',
        text: waiting.length
          ? `${waiting.join(' and ')} ${waiting.length === 1 ? 'has' : 'have'} not moved yet today. A "Spot me" nudge is a friendly way to start.`
          : 'Everyone has moved today. Send some kudos.',
        reasoning: 'Read todayâ€™s squad check-ins.',
        action: { label: 'Open Squad', kind: 'open_squad' },
      }
    }
    default: {
      const mins = message.match(/(\d{1,2})\s*(min|m\b)/i)?.[1]
      return {
        agentName: 'Coach Nova',
        text: `${mins ? `${mins} minutes is plenty.` : 'Letâ€™s keep it simple.'} I will build ${ctx.setting === 'gym' ? 'a gym' : ctx.setting === 'minimal' ? 'a dumbbell' : 'a no-equipment'} session with a setup cue for every move. Swap anything you dislike.`,
        reasoning: 'General training request routes to the planner.',
        action: { label: `Start ${FLEX_MINUTES}-minute Flex Rep`, kind: 'start_flex' },
      }
    }
  }
}

export async function route(message: string, ctx: AgentContext): Promise<{ reply: AgentReply; log: AgentDecisionLog }> {
  const intent = classify(message)
  const local = localReply(message, ctx)
  // Safety-critical replies are never sent to, or replaced by, a remote model.
  const remote = intent === 'pain' || intent === 'safety' ? null : await askProxy(message, local.agentName)
  const engineMode = remote ? 'proxy' : 'local'
  const checked = guard(remote ?? local.text)
  const flags = intent === 'pain' ? ['pain-advisory'] : intent === 'safety' ? ['blocked-topic'] : checked.flags
  const reply: AgentReply = { ...local, text: checked.text, safetyFlags: flags, engineMode }
  return {
    reply,
    log: makeLog(reply.agentName, `message:${intent}`, message.slice(0, 80), reply.text.slice(0, 100), reply.reasoning, flags.length === 0, engineMode),
  }
}

