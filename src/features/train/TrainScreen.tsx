import { Camera, ListChecks, Music, Play } from 'lucide-react'
import { useState } from 'react'
import { allowedFor, exerciseById, EXERCISES, FLEX_MINUTES } from '../../agents/coachNova'
import { planFor, useAppStore } from '../../store/useAppStore'
import type { Setting, UserProfile } from '../../types/domain'
import { MuscleMapCard } from './MuscleMapCard'
import { SetupCueSheet } from './SetupCueSheet'
import { WorkoutPlayer } from './WorkoutPlayer'

const VIBE: Record<UserProfile['musicVibe'], [string, string]> = {
  pump: ['Pump', 'workout pump playlist'], chill: ['Chill', 'chill lofi workout playlist'], bollywood: ['Bollywood', 'bollywood workout playlist'],
}

export function TrainScreen() {
  const s = useAppStore()
  const [cue, setCue] = useState<string | null>(null)
  const [browse, setBrowse] = useState(false)
  const plan = planFor(s, s.minutesChoice)
  const library = EXERCISES.filter((e) => allowedFor(s.profile.setting, e))

  return (
    <div className="screen stack">
      <header><h1 className="h1">Train</h1><p className="muted">Quietest time you picked: {s.profile.quietHourSlot}</p></header>
      <div className="segment" role="group" aria-label="Equipment">
        {([['home', 'Home'], ['minimal', 'Dumbbells'], ['gym', 'Gym']] as Array<[Setting, string]>).map(([v, label]) => (
          <button key={v} aria-pressed={s.profile.setting === v} disabled={!!s.active} onClick={() => s.updateProfile({ setting: v })}>{label}</button>
        ))}
      </div>

      {s.active ? <WorkoutPlayer /> : (
        <>
          <section className="card hero stack">
            <div><h2 className="h2">{plan.title}</h2><p className="muted">{plan.warmup}</p></div>
            {plan.items.map((it) => {
              const ex = exerciseById(it.exerciseId)!
              return (
                <button key={it.exerciseId} className="between" onClick={() => setCue(ex.id)} style={{ background: 'none', border: 0, padding: 0, textAlign: 'left' }}>
                  <span><span className="h3">{ex.name}</span><br /><span className="muted">{it.sets} × {it.reps}</span></span>
                  <ListChecks size={18} className="lime" aria-label="Open setup card" />
                </button>
              )
            })}
            <div className="segment" role="group" aria-label="Time available">
              {[5, FLEX_MINUTES, 25, 40].filter((v, i, a) => a.indexOf(v) === i).map((m) => (
                <button key={m} aria-pressed={s.minutesChoice === m} onClick={() => s.setMinutes(m)}>{m} min</button>
              ))}
            </div>
            <button className="btn-primary" onClick={() => s.startSession()}><Play size={18} fill="currentColor" /> Start session</button>
            <button className="btn-secondary" onClick={() => s.openSheet('formlens')}><Camera size={16} /> Check my form</button>
          </section>
          {s.profile.setting === 'gym' && (
            <section className="card">
              <h3 className="h3">First visit, 20 minutes</h3>
              <p className="muted">Go at a quiet hour. Walk 5 minutes. Try leg press, chest press and seated row, 2 light sets each. Stretch and head home. Read each setup card before walking over.</p>
            </section>
          )}
        </>
      )}

      <MuscleMapCard />

      <section className="card stack">
        <div className="between"><h3 className="h3 row"><Music size={17} className="lime" /> Workout music</h3></div>
        <div className="wrap">
          {(Object.keys(VIBE) as Array<UserProfile['musicVibe']>).map((v) => (
            <button key={v} className="chip" aria-pressed={s.profile.musicVibe === v} onClick={() => s.updateProfile({ musicVibe: v })}>{VIBE[v][0]}</button>
          ))}
          <a className="pill-lime" style={{ display: 'inline-flex', alignItems: 'center' }} target="_blank" rel="noreferrer"
            href={`https://open.spotify.com/search/${encodeURIComponent(VIBE[s.profile.musicVibe][1])}`}>Open Spotify</a>
        </div>
      </section>

      <section className="card stack">
        <button className="between" style={{ background: 'none', border: 0, padding: 0 }} onClick={() => setBrowse(!browse)} aria-expanded={browse}>
          <h3 className="h3">Move library ({library.length})</h3><span className="muted">{browse ? 'Hide' : 'Show'}</span>
        </button>
        {browse && library.map((e) => (
          <button key={e.id} className="between" style={{ background: 'none', border: 0, padding: '4px 0', textAlign: 'left' }} onClick={() => setCue(e.id)}>
            <span>{e.name}</span><span className="muted">{e.pattern}</span>
          </button>
        ))}
      </section>
      {cue && <SetupCueSheet exerciseId={cue} onClose={() => setCue(null)} />}
    </div>
  )
}
