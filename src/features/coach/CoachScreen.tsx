import { ArrowUp, Bot, Info } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { FLEX_MINUTES } from '../../agents/coachNova'
import { route } from '../../agents/orchestrator'
import { proxyEnabled } from '../../agents/optionalProxy'
import { dayKey } from '../../lib/date'
import { useAppStore } from '../../store/useAppStore'
import type { AgentName, AgentReply } from '../../types/agents'

const AGENTS: Array<[AgentName, string]> = [
  ['Orchestrator', 'Routes requests and applies safety'],
  ['Coach Nova', 'Builds plans and swaps moves'],
  ['Comeback Kai', 'Protects streaks, no guilt'],
  ['Squad Pulse', 'Scores fair effort, sends nudges'],
  ['FormLens', 'Checks form on your device'],
  ['NutriSnap', 'Quick-logs Indian meals'],
]
const PROMPTS = ['I only have 10 mins', "I'm scared of the squat rack", 'I missed 2 days', 'Quick hostel protein meal']

interface Turn { you: string; reply: AgentReply }

export function CoachScreen() {
  const s = useAppStore()
  const [text, setText] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (turns.length) end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [turns])

  const ask = async (message: string) => {
    if (!message.trim() || busy) return
    setBusy(true); setText('')
    const { reply, log } = await route(message, {
      name: s.profile.displayName, setting: s.profile.setting, freezesRemaining: s.profile.freezesRemaining,
      streakDays: s.profile.streakDays, ifThenAnchor: s.profile.ifThenAnchor, squad: s.squad,
      meals: s.meals.filter((m) => dayKey(new Date(m.dateIso)) === dayKey(new Date())),
    })
    s.addLog(log)
    setTurns((t) => [...t, { you: message, reply }])
    setBusy(false)
  }

  const act = (kind: NonNullable<AgentReply['action']>['kind']) => {
    if (kind === 'start_flex') s.startSession(FLEX_MINUTES)
    else if (kind === 'open_formlens') s.openSheet('formlens')
    else s.setTab(kind === 'open_train' ? 'train' : kind === 'open_squad' ? 'squad' : 'fuel')
  }

  const lastSeen = (name: AgentName) => s.logs.find((l) => l.agentName === name)

  return (
    <div className="screen stack">
      <header className="between">
        <div><h1 className="h1">Coach</h1><p className="muted">{proxyEnabled ? 'Optional server model with local fallback' : 'Six scripted agents running on your device'}</p></div>
        <button className="icon-btn" onClick={() => s.openSheet('credits')} aria-label="About, safety and credits"><Info size={18} /></button>
      </header>

      <div className="wrap">
        {PROMPTS.map((p) => <button key={p} className="chip" onClick={() => ask(p)}>{p}</button>)}
      </div>

      {turns.map((t, i) => (
        <div key={i} className="stack" style={{ gap: 8 }}>
          <p style={{ alignSelf: 'flex-end', background: 'var(--muscle-rest)', padding: '10px 14px', borderRadius: '16px 16px 4px 16px', fontSize: 14, maxWidth: '85%' }}>{t.you}</p>
          <div className="card stack" style={{ gap: 8 }}>
            <h3 className="h3 lime row"><Bot size={16} /> {t.reply.agentName}</h3>
            <p style={{ fontSize: 14, lineHeight: 1.5 }}>{t.reply.text}</p>
            <details className="muted"><summary style={{ cursor: 'pointer' }}>Why this recommendation?</summary>
              <p>{t.reply.reasoning}</p>
              <p>Engine: {t.reply.engineMode}. Safety: {t.reply.safetyFlags.join(', ') || 'passed'}.</p>
            </details>
            {t.reply.action && <button className="btn-secondary" onClick={() => act(t.reply.action!.kind)}>{t.reply.action.label}</button>}
          </div>
        </div>
      ))}
      <div ref={end} />

      <form className="card stack" onSubmit={(e) => { e.preventDefault(); ask(text) }}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about today, food or your squad" aria-label="Message the coach" />
        <button className="btn-primary" type="submit" disabled={busy || !text.trim()}><ArrowUp size={18} strokeWidth={3} /> Ask coach</button>
      </form>

      <section className="card stack">
        <h3 className="h3">Your agents</h3>
        {AGENTS.map(([name, role]) => {
          const log = lastSeen(name)
          return (
            <details key={name}>
              <summary className="between" style={{ cursor: 'pointer', listStyle: 'none' }}>
                <span><span className="h3">{name}</span><br /><span className="muted">{role}</span></span>
                <span className="pill" style={{ fontSize: 11, color: log ? 'var(--accent-lime)' : undefined }}>{log ? 'Acted' : 'Ready'}</span>
              </summary>
              <p className="muted" style={{ marginTop: 6 }}>{log ? `${log.triggerEvent}: ${log.outputSummary}. ${log.reasoning}` : 'Nothing to report yet.'}</p>
            </details>
          )
        })}
      </section>

      <section className="card stack">
        <h3 className="h3">Decision log</h3>
        {s.logs.slice(0, 6).map((l) => (
          <div key={l.id}>
            <div className="between"><span style={{ fontSize: 13, fontWeight: 700 }}>{l.agentName}</span><span className="muted">{new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(l.timestampIso))}</span></div>
            <p className="muted">{l.outputSummary}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
