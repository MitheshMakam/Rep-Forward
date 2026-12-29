import { Flame, PartyPopper } from 'lucide-react'
import { useState } from 'react'
import { FLEX_MINUTES } from '../../agents/coachNova'
import { useAppStore } from '../../store/useAppStore'
import type { ComfortLevel, Goal, Setting } from '../../types/domain'
import { Sheet } from '../../ui/Sheet'

const GOALS: Array<[Goal, string]> = [['strength', 'Feel stronger'], ['consistency', 'Build a habit'], ['move_more', 'Move more']]
const PLACES: Array<[Setting, string]> = [['home', 'At home, no equipment'], ['minimal', 'With a pair of dumbbells'], ['gym', 'At a gym, first visits']]
const COMFORT: Array<[ComfortLevel, string, number]> = [['brand_new', 'Brand new', 10], ['returning', 'Coming back', 15], ['steady', 'Fairly steady', 30]]
const ANCHORS = [
  'If I finish college at 6 PM, then I move for 10 minutes.',
  'If I brush my teeth in the morning, then I move for 10 minutes.',
  'If I close my laptop after work, then I move for 10 minutes.',
]
const SLOTS = ['6 AM to 8 AM', '2 PM to 4 PM', '9 PM to 10 PM']

export function OnboardingSheet({ startAtName = false }: { startAtName?: boolean }) {
  const s = useAppStore()
  const [step, setStep] = useState(startAtName ? 3 : 0)
  const [anchor, setAnchor] = useState(s.profile.ifThenAnchor)
  const [slot, setSlot] = useState(s.profile.quietHourSlot)
  const [name, setName] = useState(s.profile.displayName)

  const choose = (patch: Parameters<typeof s.updateProfile>[0]) => { s.updateProfile(patch); setStep(step + 1) }
  const titles = ['What are you here for?', 'Where will you move?', 'How comfortable do you feel?', 'Your name and daily cue']

  return (
    <Sheet title={titles[step]} onClose={() => s.openSheet(null)}>
      <div className="bar"><i style={{ width: `${((step + 1) / 4) * 100}%` }} /></div>
      {step === 0 && GOALS.map(([v, l]) => <button key={v} className="btn-secondary" onClick={() => choose({ goal: v })}>{l}</button>)}
      {step === 1 && PLACES.map(([v, l]) => <button key={v} className="btn-secondary" onClick={() => choose({ setting: v })}>{l}</button>)}
      {step === 2 && COMFORT.map(([v, l, t]) => <button key={v} className="btn-secondary" onClick={() => choose({ comfortLevel: v, targetMinutesPerDay: t })}>{l}, {t} min a day</button>)}
      {step === 3 && (
        <>
          <label className="muted">Your name (stays on this device)
            <input className="input" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
          </label>
          {ANCHORS.map((a) => <button key={a} className="chip" style={{ padding: 12 }} aria-pressed={anchor === a} onClick={() => setAnchor(a)}>{a}</button>)}
          <label className="muted">Or write your own If-Then plan
            <input className="input" value={anchor} maxLength={120} onChange={(e) => setAnchor(e.target.value)} />
          </label>
          <p className="muted">When is it usually quietest?</p>
          <div className="segment">{SLOTS.map((x) => <button key={x} aria-pressed={slot === x} onClick={() => setSlot(x)}>{x}</button>)}</div>
          <button className="btn-primary" onClick={() => {
            s.updateProfile({ ifThenAnchor: anchor.trim() || ANCHORS[0], quietHourSlot: slot, displayName: name.trim() || 'Aarav', onboardingDone: true })
            s.openSheet(null); s.notify(startAtName ? 'Your name and cue are updated' : 'Your plan is ready')
          }}>Save my plan</button>
        </>
      )}
    </Sheet>
  )
}

export function RestSheet() {
  const s = useAppStore()
  const left = s.profile.freezesRemaining
  return (
    <Sheet title="That's okay" onClose={() => s.openSheet(null)}>
      <p className="muted">
        {left > 0
          ? `Rest today. A streak freeze will cover it automatically (${left} left this month).`
          : 'Rest today. You have no freezes left this month, so the streak counter would restart. Your total active days stay.'}
      </p>
      <button className="btn-primary" onClick={() => s.startSession(Math.min(5, FLEX_MINUTES))}>Do just {Math.min(5, FLEX_MINUTES)} minutes instead</button>
      <button className="btn-secondary" onClick={() => { s.openSheet(null); s.notify('Rest well. See you tomorrow.') }}>Take a rest day</button>
    </Sheet>
  )
}

export function KaiSheet() {
  const s = useAppStore()
  const k = s.kai!
  return (
    <Sheet title={k.headline} onClose={s.dismissKai}>
      <div className="row"><Flame size={34} className="lime" /><div><h3 className="h3">Comeback Kai</h3><p className="muted">{k.freezesUsed ? `${k.freezesUsed} freeze used, ${k.freezesRemaining} left` : `${k.freezesRemaining} freezes left`}</p></div></div>
      <p style={{ lineHeight: 1.55 }}>{k.message}</p>
      <details className="muted"><summary>Why this recommendation?</summary><p>{k.reasoning}</p></details>
      <button className="btn-primary" onClick={() => s.startSession(FLEX_MINUTES)}>Start {FLEX_MINUTES} easy minutes</button>
      <button className="btn-secondary" onClick={s.dismissKai}>Not right now</button>
    </Sheet>
  )
}

export function SummarySheet() {
  const s = useAppStore()
  const x = s.summary!
  return (
    <Sheet title={x.counted ? 'That counts' : 'A good start'} onClose={s.dismissSummary}>
      <div className="row"><PartyPopper size={34} className="lime" /><p>{x.counted ? `${x.streak}-day streak. The goblin felt that one.` : 'Your sets are saved. Five minutes on the session timer counts the day toward your streak.'}</p></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center' }}>
        {[[x.minutes, 'minutes'], [`+${x.points}`, 'raid points'], [`+${x.xp}`, 'XP']].map(([v, l]) => (
          <div key={l} className="card"><div style={{ fontSize: 26, fontWeight: 800 }} className="lime">{v}</div><div className="muted">{l}</div></div>
        ))}
      </div>
      {x.muscles.length > 0 && <p className="muted">Lit up today: {x.muscles.join(', ')}</p>}
      <button className="btn-primary" onClick={() => { s.dismissSummary(); s.openSheet('story') }}>Make my story card</button>
      <button className="btn-secondary" onClick={() => { s.dismissSummary(); s.setTab('squad') }}>See the squad raid</button>
    </Sheet>
  )
}
