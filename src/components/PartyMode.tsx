import { useEffect, useState } from 'react'
import { useApp } from '../lib/app'
import { CountdownDigits } from './CountdownDigits'
import { Icon } from './Icon'

interface Sentinel {
  released: boolean
  release(): Promise<void>
  addEventListener(type: 'release', listener: () => void): void
}

type WakeApi = { request(type: 'screen'): Promise<Sentinel> }

function wakeLockApi(): WakeApi | null {
  const nav = navigator as Navigator & { wakeLock?: WakeApi }
  return nav.wakeLock ?? null
}

type WakeStatus = 'requesting' | 'on' | 'unsupported' | 'denied'

/** Full-screen Party Mode that asks the Screen Wake Lock API to keep the screen awake. */
export function PartyMode() {
  const { clock, state, leavePartyMode, reducedMotion } = useApp()
  const [wake, setWake] = useState<WakeStatus>('requesting')
  const [fullscreenNote, setFullscreenNote] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const api = wakeLockApi()
    if (!api) {
      setWake('unsupported')
      return
    }
    let lock: Sentinel | null = null
    let retry = 0
    const acquire = async () => {
      try {
        const sentinel = await api.request('screen')
        if (!active) {
          void sentinel.release().catch(() => undefined)
          return
        }
        lock = sentinel
        setWake('on')
        sentinel.addEventListener('release', () => {
          lock = null
          if (!active) return
          // The browser releases the lock when the page is hidden; ask again when it is back.
          retry = window.setTimeout(() => {
            if (active && !lock) void acquire()
          }, 300)
        })
      } catch {
        if (active) setWake('denied')
      }
    }
    void acquire()
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && active && !lock) {
        window.clearTimeout(retry)
        void acquire()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      active = false
      window.clearTimeout(retry)
      document.removeEventListener('visibilitychange', onVisibility)
      if (lock) void lock.release().catch(() => undefined)
    }
  }, [])

  const toggleFullscreen = async () => {
    const root = document.documentElement
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
        setFullscreenNote(null)
      } else if (typeof root.requestFullscreen === 'function') {
        await root.requestFullscreen()
        setFullscreenNote(null)
      } else {
        setFullscreenNote('Full screen is not available in this browser. Turn your phone sideways to get more room.')
      }
    } catch {
      setFullscreenNote('The browser blocked full screen. Turn your phone sideways to get more room, or use your browser menu.')
    }
  }

  const name = state.name.trim()
  const wakeText =
    wake === 'on'
      ? 'Screen wake lock is on. The screen stays awake while Party Mode is open.'
      : wake === 'requesting'
        ? 'Asking the browser to keep the screen awake…'
        : wake === 'unsupported'
          ? 'This browser cannot keep the screen awake. Set a long screen timeout in your phone settings, or tap the screen now and then.'
          : 'The browser refused to keep the screen awake (battery saver can cause this). Plug in the charger, set a longer screen timeout, or tap the screen now and then.'

  return (
    <div className="party-mode" role="dialog" aria-modal="true" aria-label="Party Mode">
      <div className="pm-top">
        <span className="pm-live">
          <i aria-hidden="true" />
          {clock.phase === 'celebrating' ? 'It is midnight' : 'Counting down'}
        </span>
        <button type="button" className="btn-icon" onClick={leavePartyMode} aria-label="Exit Party Mode">
          <Icon name="close" />
        </button>
      </div>

      <div className="pm-main">
        {clock.phase === 'celebrating' ? (
          <div className="pm-newyear">
            <p className="eyebrow">Happy New Year</p>
            <p className="pm-year">{clock.targetYear}</p>
            {name && <p className="pm-name">{name}</p>}
          </div>
        ) : (
          <>
            <CountdownDigits clock={clock} variant="party" />
            <p className="pm-date">
              {clock.midnightLabel} · {clock.zoneLabel}
            </p>
          </>
        )}
      </div>

      <div className="pm-foot">
        <p className={`pm-wake pm-wake--${wake}`} role="status">
          {wakeText}
        </p>
        {fullscreenNote && <p className="pm-note">{fullscreenNote}</p>}
        {reducedMotion && <p className="pm-note">Reduced motion is on: the sky stays calm.</p>}
        <div className="pm-actions">
          <button type="button" className="btn btn-ghost" onClick={() => void toggleFullscreen()}>
            <Icon name="expand" size={18} /> Full screen
          </button>
          <button type="button" className="btn" onClick={leavePartyMode}>
            Exit Party Mode
          </button>
        </div>
      </div>
    </div>
  )
}
