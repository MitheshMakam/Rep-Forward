import Model, { type IExerciseData, type Muscle } from 'react-body-highlighter'
import { useAppStore } from '../../store/useAppStore'

const MINE: Record<string, Muscle> = {
  abdominals: 'abs', biceps: 'biceps', calves: 'calves', chest: 'chest', glutes: 'gluteal', hamstrings: 'hamstring', lats: 'upper-back',
  'lower back': 'lower-back', 'middle back': 'upper-back', quadriceps: 'quadriceps', shoulders: 'front-deltoids', traps: 'trapezius', triceps: 'triceps',
}

export function SquadCoverage() {
  const members = useAppStore((s) => s.squad.members)
  const sessions = useAppStore((s) => s.sessions)
  const weekAgo = Date.now() - 7 * 86_400_000
  const mine = sessions.filter((x) => Date.parse(x.dateIso) > weekAgo).flatMap((x) => x.musclesTrained).map((m) => MINE[m]).filter(Boolean)
  const count = new Map<Muscle, number>()
  members.forEach((m) => {
    const list = m.id === 'me' ? mine : (m.musclesThisWeek as Muscle[])
    new Set(list).forEach((muscle) => count.set(muscle, (count.get(muscle) ?? 0) + 1))
  })
  const data: IExerciseData[] = [...count].map(([muscle, n]) => ({ name: muscle, muscles: [muscle], frequency: Math.min(3, n) }))

  return (
    <section className="card stack" aria-label="Squad muscle coverage">
      <div><h3 className="h3">Squad muscle coverage</h3><p className="muted">What the four of you trained together. Brighter means more of you.</p></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, maxWidth: 260, margin: '0 auto' }}>
        {(['anterior', 'posterior'] as const).map((view) => (
          <Model key={view} type={view} data={data} bodyColor="#1a241c" highlightedColors={['#4a6b0e', '#7ca808', '#b7ff00']} />
        ))}
      </div>
    </section>
  )
}
