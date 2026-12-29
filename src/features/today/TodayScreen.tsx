import { CalendarCheck, Flame, Info, Play, Snowflake, Sparkles } from 'lucide-react'
import { FLEX_MINUTES, exerciseById } from '../../agents/coachNova'
import { dayKey, niceDate } from '../../lib/date'
import { planFor, useAppStore } from '../../store/useAppStore'
import { ProgressCard } from './ProgressCard'
import { TodayVaultPill } from '../fuel/DropVaultCard'
import { RepDial } from '../../ui/RepDial'

export function TodayScreen() {
  const s = useAppStore()
  const { profile, minutesChoice } = s
  const doneToday = s.lastActiveDay === dayKey(new Date())
  const isFlex = minutesChoice <= FLEX_MINUTES
  const plan = planFor(s, minutesChoice)
  const toNext = 7 - (profile.streakDays % 7 || (profile.streakDays ? 7 : 0))

  return (
    <div className="screen stack">
      <header className="between">
        <div>
          <p className="muted">{niceDate(new Date())}</p>
          <div className="row" style={{ gap: 6 }}>
            <h1 className="h1" style={{ margin: 0 }}>Hi {profile.displayName}</h1>
            <button className="btn-quiet" style={{ minHeight: 30 }} onClick={() => s.openSheet('profile')}>Edit name</button>
          </div>
        </div>
        <button className="icon-btn" onClick={() => s.openSheet('credits')} aria-label="About, safety and credits"><Info size={18} /></button>
      </header>

      <div className="row">
        <span className="pill"><Flame size={15} className="lime" /> {profile.streakDays}-day streak</span>
        <span className="pill"><Snowflake size={15} color="#9fd8ff" /> {profile.freezesRemaining} {profile.freezesRemaining === 1 ? 'freeze' : 'freezes'}</span>
      </div>
      <TodayVaultPill />

      <section className="card hero stack" aria-labelledby="hero-title">
        <div>
          <h2 className="h2" id="hero-title">{doneToday ? 'Today counts. Nicely done.' : 'One small step today'}</h2>
          <p className="muted">{doneToday ? 'Extra movement is optional.' : isFlex ? `${FLEX_MINUTES} minutes is enough.` : 'A fuller session, at your pace.'}</p>
        </div>
        <RepDial total={30} filled={doneToday ? 30 : Math.min(30, minutesChoice)} label={`${minutesChoice} minute session`}>
          <span style={{ fontSize: 68, fontWeight: 800, lineHeight: 1 }}>{minutesChoice}</span>
          <span className="muted">minutes</span>
        </RepDial>
        <div className="segment" role="group" aria-label="Session length">
          {[5, FLEX_MINUTES, 25, 40].filter((v, i, all) => all.indexOf(v) === i).map((m) => (
            <button key={m} aria-pressed={minutesChoice === m} onClick={() => s.setMinutes(m)}>
              {m === FLEX_MINUTES ? `Flex ${m}` : `${m} min`}
            </button>
          ))}
        </div>
        <p className="muted" style={{ textAlign: 'center' }}>
          {plan.items.map((i) => exerciseById(i.exerciseId)?.name).join(', ')}
        </p>
        <button className="btn-primary" onClick={() => s.startSession()}>
          <Play size={18} fill="currentColor" /> {s.active ? 'Resume session' : `Start ${minutesChoice}-minute session`}
        </button>
        {!doneToday && !s.active && <button className="btn-quiet" onClick={() => s.openSheet('rest')}>Not today</button>}
      </section>

      <section className="card row" style={{ alignItems: 'flex-start' }}>
        <Sparkles size={20} className="lime" style={{ flex: 'none' }} />
        <div>
          <h3 className="h3">Coach Nova</h3>
          <p className="muted">
            {doneToday
              ? 'Recovery is part of training. Sleep, water and a normal meal are good next steps.'
              : profile.streakDays && toNext === 1
                ? 'Today unlocks your 7-day consistency badge.'
                : `Your plan: ${profile.ifThenAnchor}`}
          </p>
        </div>
      </section>

      <ProgressCard />

      <section className="card between">
          <div>
            <h3 className="h3">{profile.onboardingDone ? 'Your setup' : 'Make it yours'}</h3>
            <p className="muted">{profile.onboardingDone ? 'Edit your goal, place, comfort level, and daily cue.' : 'Choose your goal, place, comfort level, and name.'}</p>
          </div>
          <button className="pill-lime" onClick={() => s.openSheet('onboarding')}>{profile.onboardingDone ? 'Edit setup' : 'Set up'}</button>
      </section>

      {profile.longestStreak >= 7 && (
        <section className="card between">
          <div className="row">
            <CalendarCheck className="lime" />
            <div><h3 className="h3">7-day badge earned</h3><p className="muted">{profile.totalActiveDays} active days in total</p></div>
          </div>
          <button className="pill-lime" onClick={() => s.openSheet('story')}>Share</button>
        </section>
      )}
    </div>
  )
}
