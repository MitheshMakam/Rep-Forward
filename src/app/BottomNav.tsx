import { Dumbbell, House, MessageCircle, Users, Utensils } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import type { Tab } from '../types/domain'

export const TABS: Array<[Tab, string, typeof House]> = [
  ['today', 'Today', House], ['train', 'Train', Dumbbell], ['squad', 'Squad', Users], ['fuel', 'Fuel', Utensils], ['coach', 'Coach', MessageCircle],
]

export function BottomNav() {
  const tab = useAppStore((s) => s.tab)
  const setTab = useAppStore((s) => s.setTab)
  return (
    <nav className="bottom-nav" aria-label="Main">
      {TABS.map(([id, label, Icon]) => (
        <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
          <Icon size={20} />{label}
        </button>
      ))}
    </nav>
  )
}
