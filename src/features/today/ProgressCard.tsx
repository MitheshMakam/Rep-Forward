import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, dayKey } from '../../lib/date'
import { useAppStore } from '../../store/useAppStore'

/** Personal session history, rendered as a compact calendar with no fabricated check-ins. */
export function ProgressCard() {
  const { profile, sessions } = useAppStore()
  const today = new Date()
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const minutes = new Map<string, number>()
  sessions.forEach((x) => {
    const key = dayKey(new Date(x.dateIso))
    minutes.set(key, (minutes.get(key) ?? 0) + x.durationMin)
  })
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const start = addDays(first, -((first.getDay() + 6) % 7))
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const thisMonth = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth()
  const monthDays = days.filter((d) => d.getMonth() === month.getMonth())
  const workoutDays = monthDays.filter((d) => (minutes.get(dayKey(d)) ?? 0) > 0).length
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(month)
  const form = Math.min(100, profile.formChecks * 20)
  const milestones: Array<[string, boolean]> = [
    ['First session', sessions.length > 0],
    ['10 active days', profile.totalActiveDays >= 10],
    ['7-day streak', profile.longestStreak >= 7],
    ['First form check', profile.formChecks > 0],
  ]

  return (
    <section className="card stack" aria-label="Your progress" style={{ gap: 12 }}>
      <div className="between">
        <div>
          <h3 className="h3" style={{ fontSize: 17 }}>Your activity</h3>
          <p className="muted" style={{ marginTop: 3 }}>{monthLabel} <span style={{ opacity: .55 }}>·</span> {workoutDays} active days <span style={{ opacity: .55 }}>·</span> {profile.xp} XP</p>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn" style={{ width: 34, height: 34 }} aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={16} /></button>
          <button className="icon-btn" style={{ width: 34, height: 34 }} aria-label="Next month" disabled={thisMonth} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={16} /></button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '4px 3px', textAlign: 'center' }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, i) => <span key={`${label}-${i}`} className="muted" style={{ fontSize: 10, lineHeight: '14px', fontWeight: 700 }}>{label}</span>)}
        {days.map((d) => {
          const key = dayKey(d)
          const m = minutes.get(key) ?? 0
          const inMonth = d.getMonth() === month.getMonth()
          const isToday = key === dayKey(today)
          const future = d > today
          return <span key={key} title={`${d.toDateString()}${m ? `: ${m} workout minutes` : ': no saved workout'}`}
            style={{ height: 25, display: 'grid', placeItems: 'center', position: 'relative', borderRadius: 9, border: isToday && inMonth ? '1px solid rgba(183,255,0,.55)' : '1px solid transparent', fontSize: 11, fontWeight: m ? 800 : 500, background: m ? 'rgba(183,255,0,.10)' : 'transparent', color: m ? 'var(--accent-lime)' : 'var(--text-primary)', opacity: !inMonth ? .28 : future ? .42 : 1 }}>
            {d.getDate()}
            {m > 0 && <i style={{ position: 'absolute', bottom: 3, width: 3, height: 3, borderRadius: 9, background: 'var(--accent-lime)' }} />}
          </span>
        })}
      </div>

      <div className="between" style={{ gap: 8 }}>
        <span className="muted row" style={{ gap: 6, whiteSpace: 'nowrap' }}><i style={{ width: 7, height: 7, borderRadius: 8, background: 'var(--accent-lime)' }} /> Workout logged</span>
        <span className="muted" style={{ fontSize: 11, textAlign: 'right' }}>Rest days keep your streak safe</span>
      </div>

      <div className="wrap" style={{ gap: 6 }}>
        {milestones.map(([label, done]) => (
          <span key={label} className="pill" style={{ fontSize: 11, padding: '5px 9px', color: done ? 'var(--accent-lime)' : 'var(--text-secondary)' }}>
            {done && <Check size={12} />} {label}
          </span>
        ))}
      </div>

      <div className="row" style={{ gap: 9 }}>
        <span className="muted" style={{ whiteSpace: 'nowrap', fontSize: 11 }}>Camera practice</span>
        <div className="bar" style={{ flex: 1, height: 5 }}><i style={{ width: `${form}%` }} /></div>
        <strong style={{ fontSize: 12 }}>{profile.formChecks}/5</strong>
      </div>
      <p className="muted" style={{ margin: '-6px 0 0', fontSize: 10 }}>Practice count only; it doesn’t grade your technique.</p>
    </section>
  )
}
