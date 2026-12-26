import { useApp } from '../lib/app'
import type { Clock } from '../lib/time'
import { Icon } from '../components/Icon'
import { Switch } from '../components/ui'

function rehearsalLeft(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

interface PosterValue {
  digits: string
  label: string
  unit: string
  spoken: string
}

/**
 * What the giant poster numeral shows: days to go, then on the final day hours,
 * then minutes, then seconds, all in the same huge type.
 */
function posterValue(clock: Clock): PosterValue {
  if (clock.phase === 'celebrating') {
    return {
      digits: String(clock.targetYear),
      label: 'Happy New Year!',
      unit: 'year',
      spoken: `Happy New Year, ${clock.targetYear}`,
    }
  }
  const total = clock.totalSeconds
  if (total >= 86_400) {
    const days = clock.days
    return {
      digits: String(days),
      label: days === 1 ? 'Day to go!' : 'Days to go!',
      unit: 'days',
      spoken: `${days} ${days === 1 ? 'day' : 'days'} until midnight`,
    }
  }
  if (total >= 3_600) {
    const hours = clock.hours
    return {
      digits: String(hours).padStart(2, '0'),
      label: hours === 1 ? 'Hour to go!' : 'Hours to go!',
      unit: 'hours',
      spoken: `${hours} ${hours === 1 ? 'hour' : 'hours'} until midnight`,
    }
  }
  if (total >= 60) {
    const minutes = clock.minutes
    return {
      digits: String(minutes).padStart(2, '0'),
      label: minutes === 1 ? 'Minute to go!' : 'Minutes to go!',
      unit: 'minutes',
      spoken: `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} until midnight`,
    }
  }
  const seconds = clock.seconds
  return {
    digits: String(seconds).padStart(2, '0'),
    label: seconds === 1 ? 'Second to go!' : 'Seconds to go!',
    unit: 'seconds',
    spoken: `${seconds} ${seconds === 1 ? 'second' : 'seconds'} until midnight`,
  }
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function Countdown({ onStartRotation }: { onStartRotation: () => void }) {
  const { clock, state, update, startRehearsal, stopRehearsal, rehearsalEnd, enterPartyMode, reopenCelebration } = useApp()
  const celebrating = clock.phase === 'celebrating'
  const rehearsing = rehearsalEnd !== null
  const twelveGrapes = state.settings.twelveGrapes
  const value = posterValue(clock)
  const mood = celebrating ? '' : clock.phase === 'finalTen' ? 'is-final' : clock.phase === 'finalMinute' ? 'is-minute' : ''
  const spoken = celebrating
    ? value.spoken
    : `${clock.days} days, ${clock.hours} hours, ${clock.minutes} minutes and ${clock.seconds} seconds until midnight`

  const digits = (
    <div className={`poster-number ${mood}`} role="timer" aria-label={spoken}>
      {value.digits.split('').map((digit, index) => (
        <span className="poster-slot" key={`${value.unit}-${index}-${digit}`} aria-hidden="true">
          <span className="poster-digit">{digit}</span>
        </span>
      ))}
    </div>
  )

  return (
    <div className="tab countdown-tab">
      <section
        className={`poster ${celebrating ? 'poster--done' : ''} ${value.digits.length >= 3 ? 'is-wide' : ''}`}
        aria-label={celebrating ? 'Happy New Year' : 'Countdown to midnight'}
      >
        <div className="poster-stage">
          {celebrating ? (
            <>
              <p className="poster-label poster-label--above">Happy New Year{state.name.trim() ? `, ${state.name.trim()}` : ''}!</p>
              {digits}
              <div className="poster-meta">
                <span>Date: 1 Jan {clock.targetYear}</span>
                <span className="poster-meta-line" aria-hidden="true" />
                <span>The celebration stays all day</span>
              </div>
              <p className="poster-line">Open the fireworks and the music</p>
            </>
          ) : (
            <>
              <div className="poster-row">
                {digits}
                <p className="poster-label">{value.label}</p>
              </div>
              <div className="poster-meta">
                <span>Date: {clock.midnightLabel}</span>
                <span className="poster-meta-line" aria-hidden="true" />
                <span>Zone: {clock.zoneLabel}</span>
              </div>
              <p className="poster-line">until midnight, your time</p>
            </>
          )}
        </div>

        {rehearsing && (
          <p className="rehearsal-bar" role="status">
            <Icon name="play" size={14} />
            <span>Rehearsing midnight · {rehearsalLeft(clock.remainingMs)} left</span>
          </p>
        )}

        <div className="poster-actions">
          {celebrating ? (
            <button type="button" className="btn" onClick={reopenCelebration}>
              <Icon name="sparkler" size={16} /> Open the celebration
            </button>
          ) : (
            <>
              <button type="button" className="btn" onClick={enterPartyMode}>
                <Icon name="expand" size={16} /> Party mode
              </button>
              {rehearsing ? (
                <button type="button" className="btn btn-ghost" onClick={stopRehearsal}>
                  Stop rehearsal
                </button>
              ) : (
                <button type="button" className="btn btn-ghost" onClick={startRehearsal}>
                  <Icon name="play" size={16} /> Rehearse midnight
                </button>
              )}
            </>
          )}
          <button type="button" className="btn btn-ghost poster-rotate" onClick={onStartRotation}>
            <Icon name="refresh" size={16} /> Auto rotate
          </button>
        </div>

        <p className="poster-site" aria-hidden="true">
          midnight companion
        </p>
      </section>

      {!celebrating && (
        <section className="poster-detail">
          <p className="poster-fine">
            <span>{clock.days} {clock.days === 1 ? 'day' : 'days'}</span>
            <span>{pad(clock.hours)} h</span>
            <span>{pad(clock.minutes)} min</span>
            <span>{pad(clock.seconds)} s</span>
          </p>
        </section>
      )}

      {celebrating && (
        <section className="block">
          <p className="poster-detail-text">
            {clock.targetYear} is here. The celebration stays on this screen through 1 January, even if you close and reopen the app.
          </p>
        </section>
      )}

      <section className="block countdown-extra">
        <div className="line-row">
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

      <section className="block countdown-extra">
        <div className="section-head">
          <div>
            <p className="eyebrow">At midnight</p>
            <h2 className="section-title">How the moment unfolds</h2>
          </div>
        </div>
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
