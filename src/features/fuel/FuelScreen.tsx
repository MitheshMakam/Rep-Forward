import { Droplet, Mic, Minus, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { buildMeal, FOODS, mealTip, parseMeal, proteinScore } from '../../agents/nutriSnap'
import { asksExtremeDiet, asksMedical } from '../../agents/safetyGuard'
import { dayKey } from '../../lib/date'
import { useAppStore } from '../../store/useAppStore'
import type { MealEntry } from '../../types/domain'
import { FuelVaultLink } from './DropVaultCard'

interface SpeechRec {
  lang: string
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: () => void
  onend: () => void
  start: () => void
}
const Recognition = (): (new () => SpeechRec) | undefined => {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export function FuelScreen() {
  const s = useAppStore()
  const [text, setText] = useState('')
  const [source, setSource] = useState<MealEntry['source']>('text')
  const [listening, setListening] = useState(false)
  const [message, setMessage] = useState('')
  const meals = s.meals.filter((m) => dayKey(new Date(m.dateIso)) === dayKey(new Date()))
  const low = meals.reduce((t, m) => t + m.proteinBandG[0], 0)
  const high = meals.reduce((t, m) => t + m.proteinBandG[1], 0)
  const score = proteinScore(meals)
  const preview = parseMeal(text)

  const log = (input: string, src: MealEntry['source']) => {
    if (asksExtremeDiet(input) || asksMedical(input)) return setMessage('I only log everyday food. For medical or strict diet questions, please see a doctor or dietitian.')
    const matches = parseMeal(input)
    if (!matches.length) return setMessage('I did not recognise that dish. Try words like dal, roti, poha, egg or curd, or tap a chip.')
    const meal = buildMeal(input, matches, src, new Date())
    s.addMeal(meal)
    setText(''); setMessage(mealTip(meal.balanceTag))
  }

  const listen = () => {
    const R = Recognition()
    if (!R) return setMessage('Voice input is not supported in this browser. Type your meal instead.')
    const rec = new R()
    rec.lang = 'en-IN'
    rec.onresult = (e) => { setText(e.results[0][0].transcript); setSource('voice') }
    rec.onerror = () => setMessage('I could not hear that. Check microphone access or type instead.')
    rec.onend = () => setListening(false)
    setListening(true)
    rec.start()
  }

  return (
    <div className="screen stack">
      <header><h1 className="h1">Fuel</h1><p className="muted">No calorie limits and no red numbers. Just a rough protein picture.</p></header>

      <section className="card hero stack">
        <div className="between">
          <div><h2 className="h2">{meals.length ? `${low} to ${high} g protein` : 'What did you eat?'}</h2><p className="muted">{meals.length ? 'Approximate, today' : 'Tap a food or type a meal'}</p></div>
          <div style={{ textAlign: 'right' }}><div style={{ fontSize: 34, fontWeight: 800 }} className="lime">{score}</div><div className="muted">protein score</div></div>
        </div>
        <div className="bar"><i style={{ width: `${score}%` }} /></div>
        <form className="stack" onSubmit={(e) => { e.preventDefault(); log(text, source) }}>
          <div className="row">
            <input className="input" value={text} onChange={(e) => { setText(e.target.value); setSource('text') }} placeholder="2 roti, dal and curd" aria-label="Meal" />
            <button type="button" className="icon-btn" style={{ width: 46, height: 46 }} onClick={listen} aria-label="Speak your meal" aria-pressed={listening}>
              <Mic size={18} className={listening ? 'lime' : undefined} />
            </button>
          </div>
          {preview.length > 0 && <p className="muted">Found: {preview.map((m) => `${+m.quantity.toFixed(1)} × ${m.food.name}`).join(', ')}</p>}
          <button className="btn-primary" type="submit" disabled={!text.trim()}><Plus size={18} strokeWidth={3} /> Log meal</button>
        </form>
        <div className="wrap" aria-label="Quick add">
          {FOODS.filter((f) => f.quickChip).map((f) => (
            <button key={f.id} className="chip" title={f.unitLabel} onClick={() => log(f.aliases[0], 'chip')}>+ {f.name}</button>
          ))}
        </div>
        {message && <p className="muted" role="status">{message}</p>}
      </section>

      {meals.length > 0 && (
        <section className="card stack">
          <h3 className="h3">Today’s meals</h3>
          {meals.map((m) => (
            <div className="between" key={m.id}>
              <div>
                <div style={{ fontSize: 14 }}>{m.rawInput}</div>
                <div className="muted">{m.proteinBandG[0]} to {m.proteinBandG[1]} g protein, {m.balanceTag.replace('-', ' ')}</div>
              </div>
              <button className="icon-btn" onClick={() => s.removeMeal(m.id)} aria-label={`Remove ${m.rawInput}`}><Trash2 size={15} /></button>
            </div>
          ))}
        </section>
      )}

      <section className="card between">
        <div className="row"><Droplet className="lime" /><div><h3 className="h3">Water</h3><p className="muted">{s.water} {s.water === 1 ? 'glass' : 'glasses'} today</p></div></div>
        <div className="row">
          <button className="icon-btn" onClick={() => s.addWater(-1)} aria-label="Remove a glass"><Minus size={16} /></button>
          <button className="icon-btn" onClick={() => s.addWater(1)} aria-label="Add a glass"><Plus size={16} /></button>
        </div>
      </section>

      <section className="card">
        <h3 className="h3">A simple plate</h3>
        <p className="muted">Half vegetables, a quarter dal, curd, egg, paneer or chicken, a quarter roti or rice. Familiar food is good food.</p>
        <p className="muted" style={{ marginTop: 8 }}>Amounts are rough home-portion estimates informed by NIN IFCT 2017 ingredient data, not measurements.</p>
      </section>

      <FuelVaultLink />
    </div>
  )
}
