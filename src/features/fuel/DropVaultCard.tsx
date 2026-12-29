import { BadgeCheck, Lock, Ticket as TicketIcon, Unlock } from 'lucide-react'
import { useState } from 'react'
import { dayKey } from '../../lib/date'
import { useAppStore, type ArcadeChoice } from '../../store/useAppStore'
import { Sheet } from '../../ui/Sheet'

export const DROP_MILESTONES: Array<{
  day: number
  reward: string
  kind: string
  image: string | null
  choice?: ArcadeChoice
}> = [
  { day: 7, reward: 'Consistency badge', kind: 'Digital', image: null },
  { day: 30, reward: 'Adjustable hand gripper', kind: 'Pilot / Concept', image: '/handgrip.jpg', choice: 'handgrip' },
  { day: 70, reward: 'Gym shaker bottle', kind: 'Pilot / Concept', image: '/gymshaker.jpg', choice: 'shaker' },
  { day: 100, reward: 'Gym bag kit', kind: 'Pilot / Concept', image: '/gymbag.jpg', choice: 'bag' },
  { day: 150, reward: 'Lifting belt + wrist-wrap set', kind: 'Pilot / Concept', image: '/belt.jpg', choice: 'belt' },
]

function nextPhysicalDrop(days: number) {
  return DROP_MILESTONES.find((tier) => tier.image && days < tier.day) ??
    DROP_MILESTONES.filter((tier) => tier.image).at(-1)!
}

export function TodayVaultPill() {
  const days = useAppStore((s) => s.profile.totalActiveDays)
  const openSheet = useAppStore((s) => s.openSheet)
  const next = nextPhysicalDrop(days)
  return (
    <button className="card between" style={{ padding: '9px 11px', textAlign: 'left' }} onClick={() => openSheet('arcade')} aria-label={'Open Arcade Vault. Next gear reward: ' + next.reward}>
      <img src={next.image!} alt="" loading="lazy" style={{ width: 48, height: 48, flex: 'none', objectFit: 'contain', borderRadius: 10, background: '#fff', padding: 2 }} />
      <span style={{ flex: 1, minWidth: 0, fontSize: 12 }}><strong className="lime">Next gear drop</strong><span className="muted" style={{ display: 'block' }}>{Math.min(days, next.day)}/{next.day} active days · {next.reward}{days >= next.day ? ' unlocked' : ''}</span></span>
      <span className="pill-lime">Vault</span>
    </button>
  )
}

export function FuelVaultLink() {
  const days = useAppStore((s) => s.profile.totalActiveDays)
  const openSheet = useAppStore((s) => s.openSheet)
  return (
    <button className="card between" style={{ textAlign: 'left' }} onClick={() => openSheet('arcade')}>
      <span className="h3">Arcade Vault <span className="muted">· {days} active days</span></span>
      <span className="lime" aria-hidden="true">Open →</span>
    </button>
  )
}

export function SquadArcadeStatus() {
  const state = useAppStore()
  const days = state.profile.totalActiveDays
  const moved = state.squad.members.filter((member) => member.doneToday).length
  const next = nextPhysicalDrop(days)
  return (
    <button className="card between" style={{ textAlign: 'left' }} onClick={() => state.openSheet('arcade')}>
      <span>
        <strong className="h3">Arcade Drops</strong>
        <span className="muted" style={{ display: 'block' }}>Next: {next.reward} at {next.day}d · Crew: {moved}/{state.squad.members.length} moved today (demo)</span>
      </span>
      <span className="pill">Vault</span>
    </button>
  )
}

export function ArcadeVaultModal() {
  const state = useAppStore()
  const days = state.profile.totalActiveDays
  const sessionDays = new Set(state.sessions.map((session) => dayKey(new Date(session.dateIso)))).size
  const ticket = state.arcade.ticket
  const physicalDrops = DROP_MILESTONES.filter((tier) => tier.image)
  const unlockedDrop = physicalDrops.filter((tier) => days >= tier.day).at(-1)
  const claimTier = ticket
    ? DROP_MILESTONES.find((tier) => tier.day === ticket.day) ?? physicalDrops[0]
    : unlockedDrop ?? physicalDrops[0]
  const eligible = days >= claimTier.day && sessionDays >= 10
  const [termsOpen, setTermsOpen] = useState(false)

  return (
    <Sheet title="Arcade Vault" onClose={() => state.openSheet(null)}>
      <p className="lime" style={{ fontSize: 13, fontWeight: 700 }}>Pilot / Concept Arcade Rewards (simulated stock in demo)</p>
      <div className="between"><span className="muted">Active days · rest days never reset this</span><strong>{days} / 150</strong></div>
      <div className="bar"><i style={{ width: Math.min(100, days / 1.5) + '%' }} /></div>
      <div className="stack" style={{ gap: 10 }}>
        {DROP_MILESTONES.map((tier) => (
          <div key={tier.day} className="card row" style={{ alignItems: 'center', gap: 10 }}>
            {tier.image
              ? <img src={tier.image} alt={tier.reward} loading="lazy" style={{ width: 68, height: 68, flex: 'none', objectFit: 'contain', borderRadius: 10, background: '#fff', padding: 3 }} />
              : days >= tier.day ? <Unlock size={24} className="lime" /> : <Lock size={24} color="#a4aea5" />}
            <span style={{ flex: 1, minWidth: 0, fontSize: 13 }}>
              <strong>Day {tier.day} · {tier.reward}</strong><br />
              <span className="muted">{days >= tier.day ? 'Unlocked in demo' : Math.max(0, tier.day - days) + ' active days to go'} · {tier.kind}</span>
            </span>
            {tier.image && (days >= tier.day ? <Unlock size={16} className="lime" /> : <Lock size={16} color="#a4aea5" />)}
          </div>
        ))}
      </div>

      <section className="card stack">
        <h3 className="h3">Pilot claim checklist · Day {claimTier.day}</h3>
        <p className="muted row"><BadgeCheck size={15} className={days >= claimTier.day ? 'lime' : undefined} /> {days >= claimTier.day ? 'Active-day milestone reached' : (claimTier.day - days) + ' more active days to this milestone'}</p>
        <p className="muted row"><BadgeCheck size={15} className={sessionDays >= 10 ? 'lime' : undefined} /> {sessionDays}/10 distinct session days recorded</p>
        <p className="muted">Buddy verification and anti-cheat checks are not connected or required in this demo. Pilot batch counter: 100 simulated slots; no real stock is held.</p>
        {ticket ? (
          <div className="card stack" role="status">
            <h3 className="h3 lime"><TicketIcon size={16} /> Demo ticket created</h3>
            <p className="muted">{ticket.id} · {claimTier.reward}</p>
            <p className="muted">Saved on this device as a preview only. This is not a reservation, live waitlist entry, or shipping confirmation.</p>
          </div>
        ) : (
          <button className="btn-primary" onClick={() => state.joinArcadePilot(claimTier.day, claimTier.choice!)}>
            {eligible ? 'Join simulated pilot waitlist' : 'Preview claim / create demo ticket'}
          </button>
        )}
      </section>

      <button className="btn-secondary" onClick={() => setTermsOpen(!termsOpen)} aria-expanded={termsOpen}>
        {termsOpen ? 'Hide' : 'Read'} terms & item safety
      </button>
      {termsOpen && (
        <div className="card stack muted">
          <p>All rewards and stock shown here are concepts for this demo. No physical prize, voucher, waitlist, shipping, or partner offer is live. Any future pilot would publish its own eligibility, availability, and terms.</p>
          <p>Use gym accessories according to the maker's instructions and stop using damaged equipment. RepForward makes no medical or performance claims. No purchase is needed to use the app.</p>
        </div>
      )}
    </Sheet>
  )
}

export function ArcadeNoticeModal() {
  const state = useAppStore()
  const notice = state.arcadeNotice
  if (!notice) return null
  const tier = DROP_MILESTONES.find((item) => item.day === notice.day)!
  const remaining = Math.max(0, notice.day - state.profile.totalActiveDays)
  const title = notice.kind === 'unlocked' ? 'Arcade milestone reached' : notice.kind === 'near' ? 'A drop is close' : notice.day + '-day drop preview'
  const message = notice.kind === 'unlocked'
    ? 'You reached ' + notice.day + ' active days. ' + tier.reward + ' is unlocked in this demo.'
    : notice.kind === 'near'
      ? remaining + ' active day' + (remaining === 1 ? '' : 's') + ' to ' + tier.reward + '. Rest days do not reset your active-day total.'
      : 'Preview the Day 150 belt and wrist-wrap drop and local demo-ticket flow. No real prize or waitlist is available.'
  return (
    <Sheet title={title} onClose={state.dismissArcadeNotice}>
      <div className="card stack">
        {tier.image && <img src={tier.image} alt={tier.reward} style={{ width: '100%', maxHeight: 190, objectFit: 'contain', borderRadius: 12, background: '#fff' }} />}
        <h3 className="h3 lime">{tier.reward}</h3>
        <p className="muted">{message}</p>
        <p className="muted">Pilot / Concept Arcade Rewards (simulated stock in demo).</p>
      </div>
      <button className="btn-primary" onClick={() => { state.dismissArcadeNotice(); state.openSheet('arcade') }}>View Vault</button>
      <button className="btn-secondary" onClick={state.dismissArcadeNotice}>Later</button>
    </Sheet>
  )
}
