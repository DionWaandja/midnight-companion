import { useApp } from '../lib/app'
import { CountdownDigits } from '../components/CountdownDigits'
import { Icon } from '../components/Icon'
import { Switch } from '../components/ui'

function rehearsalLeft(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function Countdown() {
  const { clock, state, update, startRehearsal, stopRehearsal, rehearsalEnd, enterPartyMode, reopenCelebration } = useApp()
  const celebrating = clock.phase === 'celebrating'
  const rehearsing = rehearsalEnd !== null
  const twelveGrapes = state.settings.twelveGrapes

  return (
    <div className="tab countdown-tab">
      <section className="hero">
        {celebrating ? (
          <div className="hero-done">
            <p className="eyebrow">Happy New Year</p>
            <p className="hero-year" aria-label={String(clock.targetYear)}>
              {clock.targetYear}
            </p>
            <p className="hero-date">
              {clock.targetYear} is here. The celebration stays on this screen through 1 January, even if you close and reopen the app.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn" onClick={reopenCelebration}>
                <Icon name="sparkler" size={18} /> Open the celebration
              </button>
            </div>
          </div>
        ) : (
          <>
            <CountdownDigits clock={clock} />
            <p className="hero-date">
              until midnight · {clock.midnightLabel} · {clock.zoneLabel}
            </p>
            {rehearsing && (
              <div className="rehearsal-bar" role="status">
                <span>
                  <Icon name="play" size={16} /> Rehearsing midnight · {rehearsalLeft(clock.remainingMs)} left
                </span>
                <button type="button" className="btn btn-sm btn-ghost" onClick={stopRehearsal}>
                  Stop rehearsal
                </button>
              </div>
            )}
            <div className="hero-actions">
              <button type="button" className="btn" onClick={enterPartyMode}>
                <Icon name="expand" size={18} /> Enter Party Mode
              </button>
              {!rehearsing && (
                <button type="button" className="btn btn-ghost" onClick={startRehearsal}>
                  <Icon name="play" size={18} /> Rehearse midnight
                </button>
              )}
            </div>
            <p className="hero-note">
              Final minute: the gold ball descends. Last ten seconds: the count turns dramatic. Then the year rolls over, fireworks fill the sky and
              “Auld Lang Syne” plays.
            </p>
          </>
        )}
      </section>

      <section className="panel">
        <div className="panel-row">
          <div>
            <p className="panel-title">Start with 12 Grapes</p>
            <p className="panel-text">Twelve chimes at midnight: one grape and one wish for each. The music starts after the twelfth.</p>
          </div>
          <Switch
            checked={twelveGrapes}
            label="Start with 12 Grapes"
            onChange={(next) => update((prev) => ({ ...prev, settings: { ...prev.settings, twelveGrapes: next } }))}
          />
        </div>
      </section>

      <section className="panel panel-quiet">
        <p className="eyebrow">At midnight</p>
        <ul className="quiet-list">
          <li>The gold ball reaches the bottom in the final minute.</li>
          <li>
            A dramatic final ten seconds, then the year rolls from {clock.targetYear - 1} to {clock.targetYear}.
          </li>
          <li>Fireworks, gold confetti and vibration where your phone allows it.</li>
          <li>“Auld Lang Syne”, synthesised on the device, with a clear mute button.</li>
          <li>The celebration stays on screen through 1 January.</li>
        </ul>
      </section>
    </div>
  )
}
