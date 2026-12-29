import { useEffect } from 'react'
import { CoachScreen } from '../features/coach/CoachScreen'
import { CreditsSafetyModal } from '../features/coach/CreditsSafetyModal'
import { FuelScreen } from '../features/fuel/FuelScreen'
import { ArcadeNoticeModal, ArcadeVaultModal } from '../features/fuel/DropVaultCard'
import { KaiSheet, OnboardingSheet, RestSheet, SummarySheet } from '../features/onboarding/Sheets'
import { SquadScreen } from '../features/squad/SquadScreen'
import { StoryShareModal } from '../features/squad/StoryShareModal'
import { TodayScreen } from '../features/today/TodayScreen'
import { FormLensModal } from '../features/train/FormLensModal'
import { TrainScreen } from '../features/train/TrainScreen'
import { dayKey } from '../lib/date'
import { useAppStore } from '../store/useAppStore'
import { BottomNav, TABS } from './BottomNav'
import { DesktopDemoRail } from './DesktopDemoRail'
import { PhoneChassis } from './PhoneChassis'

const SCREENS = { today: TodayScreen, train: TrainScreen, squad: SquadScreen, fuel: FuelScreen, coach: CoachScreen }

export function App() {
  const { tab, sheet, toast, kai, summary, hydrated, arcadeNotice } = useAppStore()
  const Screen = SCREENS[tab]

  useEffect(() => {
    const timer = setInterval(() => {
      const s = useAppStore.getState()
      s.tick()
      if (s.hydrated && s.lastCheckedDay !== dayKey(new Date())) s.dailyCheck()
    }, 1000)
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || el.closest('input, textarea, select, [role="dialog"]')) return
      const s = useAppStore.getState()
      if (/^[1-5]$/.test(e.key)) s.setTab(TABS[Number(e.key) - 1][0])
      else if (e.key === 'm' || e.key === 'M') s.toggleFlex()
      else if (e.code === 'Space' && !el.closest('button, a, summary')) {
        e.preventDefault()
        if (s.active) s.toggleTimer()
        else s.startSession()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => { clearInterval(timer); window.removeEventListener('keydown', onKey) }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    const code = new URLSearchParams(location.search).get('invite')
    const s = useAppStore.getState()
    if (code === s.squad.inviteCode) s.notify(`You're in the ${s.squad.name} demo squad`)
  }, [hydrated])

  return (
    <div className="stage">
      <PhoneChassis>
        {hydrated && (
          <>
            <main style={{ height: '100%' }}><Screen key={tab} /></main>
            <BottomNav />
            {sheet === 'onboarding' && <OnboardingSheet />}
            {sheet === 'profile' && <OnboardingSheet startAtName />}
            {sheet === 'rest' && <RestSheet />}
            {sheet === 'formlens' && <FormLensModal />}
            {sheet === 'story' && <StoryShareModal />}
            {sheet === 'credits' && <CreditsSafetyModal />}
            {sheet === 'arcade' && <ArcadeVaultModal />}
            {!sheet && !kai && !summary && arcadeNotice && <ArcadeNoticeModal />}
            {!sheet && kai && <KaiSheet />}
            {!sheet && summary && <SummarySheet />}
          </>
        )}
        {toast && <div className="toast" role="status">{toast}</div>}
      </PhoneChassis>
      {hydrated && <DesktopDemoRail />}
    </div>
  )
}
