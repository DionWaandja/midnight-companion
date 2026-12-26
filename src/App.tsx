import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from './lib/app'
import type { TabId } from './types'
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

/** The order of the full-screen rotation: the countdown poster first, then the four other views. */
const ROTATE_ORDER: TabId[] = ['countdown', 'wishes', 'safety', 'party', 'reflect']
const ROTATE_MS: Record<TabId, number> = { countdown: 12000, wishes: 10000, safety: 10000, party: 10000, reflect: 10000 }
const ROTATE_LABEL: Record<TabId, string> = { countdown: 'Countdown', wishes: 'Wishes', safety: 'Safety', party: 'Party', reflect: 'Reflect' }
const FULLSCREEN_NOTE = 'Full screen is not available in this browser, so the rotation runs in this window.'

async function enterFullscreen(): Promise<boolean> {
  const root = document.documentElement
  try {
    if (document.fullscreenElement) return true
    if (typeof root.requestFullscreen !== 'function') return false
    await root.requestFullscreen()
    return Boolean(document.fullscreenElement)
  } catch {
    return false
  }
}

async function leaveFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
  } catch {
    // The browser may refuse to leave full screen; the rotation still stops.
  }
}

export default function App() {
  const { tab, clock, state, setMuted, setTab, toastMessage, partyMode, celebration, grapes, reducedMotion } = useApp()
  const [sparklerOpen, setSparklerOpen] = useState(false)

  /* ---------- full-screen auto rotation ---------- */
  const [rotating, setRotating] = useState(false)
  const [rotateIndex, setRotateIndex] = useState(0)
  const [rotateRun, setRotateRun] = useState(0)
  const [rotateNote, setRotateNote] = useState<string | null>(null)
  const [typing, setTyping] = useState(false)
  const rotatingRef = useRef(rotating)
  rotatingRef.current = rotating
  const hadFullscreen = useRef(false)

  const stopRotation = useCallback(() => {
    setRotating(false)
    setRotateNote(null)
    hadFullscreen.current = false
    void leaveFullscreen()
  }, [])

  const startRotation = useCallback(() => {
    hadFullscreen.current = false
    setRotateIndex(0)
    setRotateRun((value) => value + 1)
    setRotating(true)
    setTab('countdown')
    void enterFullscreen().then((ok) => {
      setRotateNote(ok ? null : FULLSCREEN_NOTE)
    })
  }, [setTab])

  const restartRotation = useCallback(() => {
    setRotateIndex(0)
    setRotateRun((value) => value + 1)
    setTab('countdown')
    void enterFullscreen().then((ok) => {
      setRotateNote(ok ? null : FULLSCREEN_NOTE)
    })
  }, [setTab])

  // Typing in a field pauses the rotation so nothing is lost; it resumes on blur.
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      const el = event.target as HTMLElement | null
      setTyping(!!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable))
    }
    const onFocusOut = () => setTyping(false)
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
    }
  }, [])

  const rotatePaused = rotating && (typing || partyMode || celebration.open || grapes.active)

  // Advance to the next view after its turn. The timer resets on a re-rotate and pauses on overlays or typing.
  useEffect(() => {
    if (!rotating || rotatePaused) return
    const current = ROTATE_ORDER[rotateIndex]
    const id = window.setTimeout(() => {
      const next = (rotateIndex + 1) % ROTATE_ORDER.length
      setRotateIndex(next)
      setTab(ROTATE_ORDER[next])
    }, ROTATE_MS[current])
    return () => window.clearTimeout(id)
  }, [rotating, rotatePaused, rotateIndex, rotateRun, setTab])

  // Leaving full screen with the browser's own control ends the rotation, so the two never fight.
  useEffect(() => {
    const onChange = () => {
      if (document.fullscreenElement) {
        hadFullscreen.current = true
      } else if (rotatingRef.current && hadFullscreen.current) {
        stopRotation()
      }
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [stopRotation])

  // Escape ends the rotation when the browser is not in full screen (a graceful fallback).
  useEffect(() => {
    if (!rotating) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement) stopRotation()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [rotating, stopRotation])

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

      <div className={`app ${rotating ? 'is-rotating' : ''}`} data-tab={tab} data-rotating={rotating ? 'true' : 'false'} data-rotate-index={rotateIndex}>
        <header className="topbar">
          <button type="button" className="brand" onClick={() => setTab('countdown')} aria-label="Midnight Companion, go to Countdown">
            <span className="brand-orb" aria-hidden="true" />
            <span className="brand-name">midnight</span>
            <span className="brand-year">{clock.targetYear}</span>
          </button>
          <div className="topbar-actions">
            <button type="button" className="btn-icon" onClick={startRotation} aria-label="Start auto rotation in full screen">
              <Icon name="expand" size={19} />
            </button>
            <button
              type="button"
              className="btn-icon"
              onClick={() => setMuted(!muted)}
              aria-label={muted ? 'Turn sound on' : 'Mute sound'}
              aria-pressed={muted}
            >
              <Icon name={muted ? 'mute' : 'sound'} size={19} />
            </button>
          </div>
        </header>

        <main className="screen" key={tab}>
          {tab === 'countdown' && <Countdown onStartRotation={startRotation} />}
          {tab === 'wishes' && <Wishes />}
          {tab === 'safety' && <Safety />}
          {tab === 'party' && <Party onOpenSparkler={() => setSparklerOpen(true)} />}
          {tab === 'reflect' && <Reflect />}
        </main>

        <BottomNav />
      </div>

      {rotating && (
        <div
          className="rotate-bar"
          role="region"
          aria-label="Auto rotation controls"
          data-rotate-index={rotateIndex}
          data-rotate-paused={rotatePaused ? 'true' : 'false'}
        >
          <p className="rotate-status">
            <span className="rotate-count">
              {String(rotateIndex + 1).padStart(2, '0')} / {String(ROTATE_ORDER.length).padStart(2, '0')}
            </span>
            <span className="rotate-name">
              {ROTATE_LABEL[ROTATE_ORDER[rotateIndex]]}
              {rotatePaused ? ' · paused' : ''}
            </span>
          </p>
          <div className="rotate-actions">
            <button type="button" className="btn btn-sm" onClick={restartRotation} aria-label="Re-rotate: restart from the countdown">
              <Icon name="refresh" size={15} /> Re-rotate
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={stopRotation}>
              Exit
            </button>
          </div>
          {rotateNote && (
            <p className="rotate-note" role="status">
              {rotateNote}
            </p>
          )}
        </div>
      )}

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
