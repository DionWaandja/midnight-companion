import { TAB_IDS, useApp } from '../lib/app'
import type { TabId } from '../types'
import { Icon, type IconName } from './Icon'

const TAB_META: Record<TabId, { label: string; icon: IconName }> = {
  countdown: { label: 'Countdown', icon: 'countdown' },
  wishes: { label: 'Wishes', icon: 'wishes' },
  safety: { label: 'Safety', icon: 'safety' },
  party: { label: 'Party', icon: 'party' },
  reflect: { label: 'Reflect', icon: 'reflect' },
}

export function BottomNav() {
  const { tab, setTab } = useApp()
  return (
    <nav className="bottom-nav" aria-label="Main">
      {TAB_IDS.map((id) => {
        const meta = TAB_META[id]
        const active = tab === id
        return (
          <button
            key={id}
            type="button"
            className={`nav-item ${active ? 'is-active' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            <span className="nav-icon">
              <Icon name={meta.icon} size={22} />
            </span>
            <span className="nav-label">{meta.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
