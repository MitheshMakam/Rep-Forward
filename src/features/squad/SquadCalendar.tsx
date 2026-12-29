import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Dumbbell } from 'lucide-react'
import { addDays, dayKey } from '../../lib/date'
import { useAppStore } from '../../store/useAppStore'

const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function SquadCalendar() {
  const { sessions, squad } = useAppStore()
  const today = new Date()
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [selectedKey, setSelectedKey] = useState(() => dayKey(today))
  const todayMonth = new Date(today.getFullYear(), today.getMonth(), 1)

  const activity = useMemo(() => {
    const byDay = new Map<string, { mine: number; teammates: string[]; minutes: number }>()
    const get = (key: string) => {
      const current = byDay.get(key) ?? { mine: 0, teammates: [], minutes: 0 }
      byDay.set(key, current)
      return current
    }
    for (const session of sessions) {
      const item = get(dayKey(new Date(session.dateIso)))
      item.mine += 1
      item.minutes += session.durationMin
    }
    for (const event of squad.feed) {
      if (event.type !== 'workout' && event.type !== 'flex') continue
      if (event.memberId === 'me') continue
      const member = squad.members.find((person) => person.id === event.memberId)
      if (!member) continue
      const item = get(dayKey(new Date(event.timestampIso)))
      if (!item.teammates.includes(member.name)) item.teammates.push(member.name)
    }
    const key = dayKey(today)
    squad.members.filter((member) => member.id !== 'me' && member.doneToday).forEach((member) => {
      const item = get(key)
      if (!item.teammates.includes(member.name)) item.teammates.push(member.name)
    })
    return byDay
  }, [sessions, squad.feed, squad.members, today])

  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const offset = (first.getDay() + 6) % 7
  const gridStart = addDays(first, -offset)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  const selected = activity.get(selectedKey)
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(month)
  const monthDays = cells.filter((date) => date.getMonth() === month.getMonth())
  const activeDates = monthDays.filter((date) => {
    const item = activity.get(dayKey(date))
    return Boolean(item && (item.mine || item.teammates.length))
  }).length
  const teamCheckins = monthDays.reduce((count, date) => count + (activity.get(dayKey(date))?.teammates.length ?? 0), 0)
  const currentMonth = month.getFullYear() === todayMonth.getFullYear() && month.getMonth() === todayMonth.getMonth()

  return (
    <section className="card stack" aria-label="Squad activity calendar">
      <div className="between">
        <div><h3 className="h3">Squad calendar</h3><p className="muted">Your saved workouts and squad check-ins</p></div>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={17} /></button>
          <button className="icon-btn" aria-label="Next month" disabled={currentMonth} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={17} /></button>
        </div>
      </div>
      <div className="between"><strong>{monthLabel}</strong><span className="muted">{activeDates} active days · {teamCheckins} teammate check-ins</span></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 5, textAlign: 'center' }}>
        {weekday.map((day) => <span key={day} className="muted" style={{ fontSize: 11, paddingBottom: 3 }}>{day}</span>)}
        {cells.map((date) => {
          const key = dayKey(date)
          const item = activity.get(key)
          const mine = Boolean(item?.mine)
          const teammates = Boolean(item?.teammates.length)
          const inMonth = date.getMonth() === month.getMonth()
          const isSelected = key === selectedKey
          return <button key={key} onClick={() => setSelectedKey(key)} aria-label={`${key}${mine ? ', your workout' : ''}${teammates ? `, ${item?.teammates.join(', ')} checked in` : ''}`} aria-pressed={isSelected}
            style={{ height: 38, borderRadius: 11, border: isSelected ? '1px solid var(--accent-lime)' : '1px solid transparent', background: mine ? 'rgba(183,255,0,.15)' : teammates ? 'rgba(183,255,0,.07)' : 'rgba(255,255,255,.025)', color: inMonth ? 'var(--text-primary)' : 'var(--text-secondary)', opacity: inMonth ? 1 : .35, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <span style={{ fontSize: 12, lineHeight: 1 }}>{date.getDate()}</span>
            <span aria-hidden="true" style={{ width: 5, height: 5, borderRadius: 99, background: mine ? 'var(--accent-lime)' : teammates ? '#8aa84d' : 'transparent' }} />
          </button>
        })}
      </div>
      <div className="wrap" style={{ gap: 12 }}>
        <span className="muted row" style={{ gap: 5 }}><i style={{ width: 7, height: 7, borderRadius: 9, background: 'var(--accent-lime)' }} /> Your workout</span>
        <span className="muted row" style={{ gap: 5 }}><i style={{ width: 7, height: 7, borderRadius: 9, background: '#8aa84d' }} /> Teammate check-in</span>
      </div>
      <div className="card" style={{ padding: 12, borderRadius: 14 }}>
        <div className="row"><Dumbbell size={15} className="lime" /><strong style={{ fontSize: 13 }}>{new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date(selectedKey + 'T12:00:00'))}</strong></div>
        {selected?.mine ? <p className="muted" style={{ marginTop: 7 }}>You logged {selected.mine} workout{selected.mine === 1 ? '' : 's'} · {selected.minutes} min</p> : <p className="muted" style={{ marginTop: 7 }}>No workout saved for you on this day.</p>}
        {selected?.teammates.length ? <p className="muted" style={{ marginTop: 4 }}>Squad check-ins: {selected.teammates.join(', ')}</p> : <p className="muted" style={{ marginTop: 4 }}>No teammate check-ins recorded for this date.</p>}
      </div>
      <p className="muted">Demo squad check-ins are sample data stored in this browser. Your workout marks come from your saved sessions.</p>
    </section>
  )
}
