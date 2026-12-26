import { useState } from 'react'
import { useApp } from './lib/app'
import { BottomNav } from './components/BottomNav'
import { Celebration } from './components/Celebration'
import { GrapesOverlay } from './components/GrapesOverlay'
import { Icon } from './components/Icon'
import { MidnightSky } from './components/MidnightSky'
import { PartyMode } from './components/PartyMode'
import { Sparkler } from './components/Sparkler'
import { Countdown } from './tabs/Countdown'
import { Party } from './tabs/Party'
import { Reflect } from './tabs/Reflect'
import { Safety } from './tabs/Safety'
import { Wishes } from './tabs/Wishes'

export default function App() {
  const { tab, clock, state, setMuted, setTab, toastMessage, partyMode, celebration, reducedMotion } = useApp()
  const [sparklerOpen, setSparklerOpen] = useState(false)

  const ballProgress =
    clock.phase === 'celebrating'
      ? null
      : clock.phase === 'finalMinute'
        ? 1 - clock.remainingMs / 60_000
        : clock.phase === 'finalTen'
          ? 1
          : null

  const muted = state.settings.muted

  return (
    <>
      <MidnightSky warmth={clock.warmth} ballProgress={ballProgress} reducedMotion={reducedMotion} paused={partyMode} />

      <div className="app">
        <header className="topbar">
          <button type="button" className="brand" onClick={() => setTab('countdown')} aria-label="Midnight Companion, go to Countdown">
            <span className="brand-orb" aria-hidden="true" />
            <span className="brand-name">Midnight</span>
            <span className="brand-year">{clock.targetYear}</span>
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={() => setMuted(!muted)}
            aria-label={muted ? 'Turn sound on' : 'Mute sound'}
            aria-pressed={muted}
          >
            <Icon name={muted ? 'mute' : 'sound'} />
          </button>
        </header>

        <main className="screen" key={tab}>
          {tab === 'countdown' && <Countdown />}
          {tab === 'wishes' && <Wishes />}
          {tab === 'safety' && <Safety />}
          {tab === 'party' && <Party onOpenSparkler={() => setSparklerOpen(true)} />}
          {tab === 'reflect' && <Reflect />}
        </main>

        <BottomNav />
      </div>

      {partyMode && <PartyMode />}
      {celebration.open && <Celebration />}
      <GrapesOverlay />
      {sparklerOpen && <Sparkler onClose={() => setSparklerOpen(false)} />}

      <div className="toast-region" role="status" aria-live="polite">
        {toastMessage && (
          <div className="toast" key={toastMessage.id}>
            {toastMessage.text}
          </div>
        )}
      </div>
    </>
  )
}
