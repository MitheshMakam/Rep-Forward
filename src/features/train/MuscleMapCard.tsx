import { useState } from 'react'
import Model, { type IExerciseData, type Muscle } from 'react-body-highlighter'
import { exerciseById } from '../../agents/coachNova'
import { useAppStore } from '../../store/useAppStore'

const MAP: Record<string, Muscle[]> = {
  abdominals: ['abs', 'obliques'], abductors: ['abductors'], adductors: ['adductor'], biceps: ['biceps'], calves: ['calves'],
  chest: ['chest'], forearms: ['forearm'], glutes: ['gluteal'], hamstrings: ['hamstring'], lats: ['upper-back'],
  'lower back': ['lower-back'], 'middle back': ['upper-back'], neck: ['neck'], quadriceps: ['quadriceps'],
  shoulders: ['front-deltoids', 'back-deltoids'], traps: ['trapezius'], triceps: ['triceps'],
}
const LABEL: Partial<Record<Muscle, string>> = {
  abs: 'Abs', obliques: 'Obliques', gluteal: 'Glutes', hamstring: 'Hamstrings', quadriceps: 'Quads', chest: 'Chest',
  'upper-back': 'Upper back', 'lower-back': 'Lower back', 'front-deltoids': 'Front shoulders', 'back-deltoids': 'Rear shoulders',
  biceps: 'Biceps', triceps: 'Triceps', forearm: 'Forearms', calves: 'Calves', trapezius: 'Traps', adductor: 'Inner thighs', abductors: 'Outer hips', neck: 'Neck',
}

export function MuscleMapCard() {
  const sessions = useAppStore((s) => s.sessions)
  const active = useAppStore((s) => s.active)
  const [picked, setPicked] = useState<Muscle | null>(null)

  const stats = new Map<Muscle, { sets: number; last: number }>()
  const add = (exerciseId: string, sets: number, when: number) => {
    for (const name of exerciseById(exerciseId)?.primaryMuscles ?? []) {
      for (const m of MAP[name] ?? []) {
        const prev = stats.get(m) ?? { sets: 0, last: 0 }
        stats.set(m, { sets: prev.sets + sets, last: Math.max(prev.last, when) })
      }
    }
  }
  const weekAgo = Date.now() - 7 * 86_400_000
  sessions.filter((x) => Date.parse(x.dateIso) > weekAgo)
    .forEach((x) => x.completedExercises.forEach((c) => add(c.exerciseId, c.setsDone, Date.parse(x.dateIso))))
  active?.plan.items.forEach((it, i) => active.setsDone[i] && add(it.exerciseId, active.setsDone[i], Date.now()))

  const data: IExerciseData[] = [...stats].map(([muscle, v]) => ({
    name: muscle, muscles: [muscle], frequency: v.sets >= 6 ? 3 : v.sets >= 3 ? 2 : 1,
  }))
  const info = picked ? stats.get(picked) : undefined
  const hours = info ? (Date.now() - info.last) / 3_600_000 : null

  return (
    <section className="card stack" aria-label="Muscle recovery map">
      <div className="between"><h3 className="h3">Muscle map, last 7 days</h3><span className="muted">Tap a muscle</span></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {(['anterior', 'posterior'] as const).map((view) => (
          <figure key={view} style={{ margin: 0, textAlign: 'center' }}>
            <Model type={view} data={data} bodyColor="#1a241c" highlightedColors={['#4a6b0e', '#7ca808', '#b7ff00']}
              onClick={({ muscle }) => setPicked(muscle)} svgStyle={{ cursor: 'pointer' }} />
            <figcaption className="muted">{view === 'anterior' ? 'Front' : 'Back'}</figcaption>
          </figure>
        ))}
      </div>
      <p className="muted" aria-live="polite">
        {!picked ? 'Brighter lime means more sets this week.'
          : !info ? `${LABEL[picked] ?? 'This area'}: no sets this week. It is ready whenever you are.`
          : `${LABEL[picked] ?? 'This area'}: ${info.sets} sets. ${hours! < 36 ? 'Trained recently, so give it a day or keep it light.' : 'Rested and ready for another go.'}`}
      </p>
    </section>
  )
}
