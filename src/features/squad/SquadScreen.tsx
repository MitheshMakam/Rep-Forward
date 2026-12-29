import { Flame, HandHeart, Link2, Play, Share2, Shield, Skull } from 'lucide-react'
import { SquadCoverage } from './SquadCoverage'
import { SquadCalendar } from './SquadCalendar'
import { SquadArcadeStatus } from '../fuel/DropVaultCard'
import { FLEX_MINUTES } from '../../agents/coachNova'
import { canNudge, effortPoints } from '../../agents/squadPulse'
import { dayKey } from '../../lib/date'
import { useAppStore } from '../../store/useAppStore'

export function SquadScreen() {
  const s = useAppStore()
  const { squad } = s
  const raid = squad.activeRaid
  const pct = Math.min(100, Math.round((raid.currentPoints / raid.targetPoints) * 100))
  const todayKey = dayKey(new Date())
  const doneToday = s.lastActiveDay === todayKey
  const myTodayPoints = squad.feed
    .filter((f) => f.memberId === 'me' && (f.type === 'flex' || f.type === 'workout') && dayKey(new Date(f.timestampIso)) === todayKey)
    .reduce((sum, f) => sum + Number(f.text.match(/\+(\d+)/)?.[1] ?? 0), 0)
  const ranked = [...squad.members].sort((a, b) => b.weekPoints - a.weekPoints)

  const invite = async () => {
    const url = `${location.origin}${location.pathname}?invite=${squad.inviteCode}`
    try {
      await navigator.clipboard.writeText(url)
      s.notify('Invite link copied (demo squad)')
    } catch {
      s.notify(`Invite code: ${squad.inviteCode}`)
    }
  }

  return (
    <div className="screen stack">
      <header className="between">
        <div><h1 className="h1">{squad.name}</h1><p className="muted">A fictional demo squad</p></div>
        <button className="pill-lime row" style={{ gap: 6 }} onClick={invite}><Link2 size={14} /> Invite</button>
      </header>

      <section className="card hero stack">
        <div className="between">
          <div><h2 className="h2">{raid.title}</h2><p className="muted">{raid.daysLeft} {raid.daysLeft === 1 ? 'day' : 'days'} left this week</p></div>
          <Skull size={30} className="lime" />
        </div>
        <div>
          <div className="between"><span className="muted">Couch Goblin HP remaining</span><strong>{raid.bossHpRemaining} / {raid.bossMaxHp}</strong></div>
          <div className="bar"><i style={{ width: `${(raid.bossHpRemaining / raid.bossMaxHp) * 100}%` }} /></div>
        </div>
        <div>
          <div className="between"><span className="muted">Raid damage</span><strong className="lime">{raid.currentPoints} / {raid.targetPoints} pts · {pct}%</strong></div>
          <p className="muted" style={{ margin: '6px 0' }}>Weekly member points · 100 points equals each person's daily goal</p>
          <div className="stack" style={{ gap: 8, marginTop: 6 }}>
            {ranked.map((m) => (
              <div key={m.id} className="row">
                <span style={{ width: 52, fontSize: 13, fontWeight: 700 }}>{m.id === 'me' ? 'You' : m.name}</span>
                <div className="bar" style={{ flex: 1 }}><i style={{ width: `${Math.min(100, m.weekPoints / 7)}%` }} /></div>
                <span className="muted" style={{ width: 48, textAlign: 'right' }}>{m.weekPoints} pts</span>
              </div>
            ))}
          </div>
        </div>
        <p className="muted">Your {s.profile.targetMinutesPerDay}-minute goal earns {effortPoints(s.profile.targetMinutesPerDay, s.profile.targetMinutesPerDay)} points. Today you earned {myTodayPoints}; the daily cap is 150. Each teammate is scored against their own goal.</p>
        {doneToday
          ? <button className="btn-primary" onClick={() => s.openSheet('story')}><Share2 size={18} /> Share my story card</button>
          : <button className="btn-primary" onClick={() => s.startSession(FLEX_MINUTES)}><Play size={18} fill="currentColor" /> Hit the goblin for {FLEX_MINUTES} minutes</button>}
        {!doneToday && <button className="btn-secondary" onClick={() => s.openSheet('story')}><Share2 size={16} /> Story card</button>}
      </section>

      <SquadArcadeStatus />

      <section className="card stack">
        <h3 className="h3">Friend streaks</h3>
        {squad.members.filter((m) => m.id !== 'me').map((m) => {
          return (
            <div key={m.id} className="row">
              <span className={`avatar${m.doneToday ? ' done' : ''}`}>{m.avatarInitials}</span>
              <div style={{ flex: 1 }}>
                <div className="h3">{m.name}</div>
                <div className="muted row" style={{ gap: 4 }}><Flame size={13} className="lime" /> {m.streakDays}-day streak, {m.lastSeenText.toLowerCase()}</div>
              </div>
              {!m.doneToday && (
                <button className="pill-lime" disabled={!canNudge(squad, m.id, Date.now())} onClick={() => s.nudgeMember(m.id)}>
                  {canNudge(squad, m.id, Date.now()) ? 'Spot me' : 'Sent'}
                </button>
              )}
            </div>
          )
        })}
        <p className="muted row"><Shield size={15} style={{ flex: 'none' }} /> Squad freeze tokens: {squad.freezeTokens}. Earn one when all four of you move on the same day; it covers a day after your own freezes run out.</p>
      </section>

      <SquadCoverage />

      <SquadCalendar />

      <section className="card stack">
        <h3 className="h3">Activity</h3>
        {squad.feed.slice(0, 8).map((f) => (
          <div key={f.id} className="between">
            <div><div style={{ fontSize: 14 }}>{f.text}</div><div className="muted">{new Intl.DateTimeFormat('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(f.timestampIso))}</div></div>
            <button className="chip row" style={{ gap: 5 }} onClick={() => s.kudos(f.id)} aria-label={`Give kudos, ${f.reactions} so far`}><HandHeart size={14} /> {f.reactions}</button>
          </div>
        ))}
      </section>
    </div>
  )
}
