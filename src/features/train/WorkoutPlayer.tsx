import { Camera, Check, ListChecks, Pause, Play, Repeat2 } from 'lucide-react'
import { useState } from 'react'
import { exerciseById } from '../../agents/coachNova'
import { useAppStore } from '../../store/useAppStore'
import type { CompletedExercise } from '../../types/domain'
import { RepDial } from '../../ui/RepDial'
import { SetupCueSheet } from './SetupCueSheet'

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function WorkoutPlayer() {
  const s = useAppStore()
  const a = s.active!
  const [cueOpen, setCueOpen] = useState(false)
  const [rpe, setRpe] = useState<CompletedExercise['rpeEasyToHard']>(2)
  const item = a.plan.items[a.index]
  const ex = exerciseById(item.exerciseId)!
  const total = a.plan.items.reduce((t, i) => t + i.sets, 0)
  const done = a.setsDone.reduce((t, n) => t + n, 0)
  const allDone = done >= total

  return (
    <>
      <section className="card hero stack">
        <div className="between">
          <span className="muted">{a.plan.title}</span>
          <button className="btn-quiet" onClick={s.cancelSession}>End without saving</button>
        </div>
        <RepDial total={30} filled={Math.round((done / total) * 30)} size={180} label={`${done} of ${total} sets done`}>
          <span style={{ fontSize: 40, fontWeight: 800 }}>{clock(a.elapsedSec)}</span>
          <span className="muted">{done} of {total} sets</span>
        </RepDial>
        <div style={{ textAlign: 'center' }}>
          <h2 className="h2">{allDone ? 'Every set done' : ex.name}</h2>
          <p className="muted">{allDone ? 'How did it feel?' : `Set ${Math.min(item.sets, a.setsDone[a.index] + 1)} of ${item.sets}, ${item.reps}`}</p>
        </div>
        {allDone ? (
          <div className="segment" role="group" aria-label="Effort, 1 easy to 5 hard">
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <button key={n} aria-pressed={rpe === n} onClick={() => setRpe(n)}>{n === 1 ? 'Easy' : n === 5 ? 'Hard' : n}</button>
            ))}
          </div>
        ) : (
          <p className="muted">{ex.safetyCue}</p>
        )}
        <button className="btn-primary" onClick={() => (allDone ? s.finishSession(rpe) : s.logSet())}>
          <Check size={18} strokeWidth={3} /> {allDone ? 'Finish workout' : a.setsDone[a.index] >= item.sets ? 'Move complete' : 'Set done'}
        </button>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button className="btn-secondary" onClick={s.toggleTimer}>{a.running ? <><Pause size={16} /> Pause</> : <><Play size={16} /> Resume</>}</button>
          <button className="btn-secondary" onClick={s.swapCurrent} disabled={allDone}><Repeat2 size={16} /> Swap move</button>
          <button className="btn-secondary" onClick={() => setCueOpen(true)}><ListChecks size={16} /> Setup card</button>
          <button className="btn-secondary" onClick={() => s.openSheet('formlens')}><Camera size={16} /> Form check</button>
        </div>
        {!allDone && done > 0 && <button className="btn-quiet" onClick={() => s.finishSession(rpe)}>Finish here, what I did counts</button>}
      </section>

      <section className="card stack" style={{ gap: 4 }}>
        <p className="muted">Warm up: {a.plan.warmup}</p>
        {a.plan.items.map((it, i) => (
          <button key={it.exerciseId} className="between" onClick={() => s.goTo(i)} aria-current={i === a.index}
            style={{ background: 'none', border: 0, padding: '10px 0', textAlign: 'left', color: i === a.index ? 'var(--accent-lime)' : undefined }}>
            <span className="h3">{exerciseById(it.exerciseId)!.name}</span>
            <span className="muted">{a.setsDone[i]}/{it.sets} sets</span>
          </button>
        ))}
      </section>
      {cueOpen && <SetupCueSheet exerciseId={item.exerciseId} onClose={() => setCueOpen(false)} />}
    </>
  )
}
