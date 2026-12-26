import { useEffect, useState, type CSSProperties } from 'react'
import { useApp } from '../lib/app'
import { startAnthem, stopAnthem } from '../lib/audio'
import { Fireworks } from './Fireworks'
import { Icon } from './Icon'

const CONFETTI_COLORS = ['#CDB07D', '#E8D5AE', '#F3EFE6', '#8E7A52', '#B79A66']

interface ConfettiPiece {
  left: number
  delay: number
  duration: number
  drift: number
  spin: number
  width: number
  height: number
  color: string
}

function Confetti({ count }: { count: number }) {
  const [pieces] = useState<ConfettiPiece[]>(() =>
    Array.from({ length: count }, () => ({
      left: Math.random() * 100,
      delay: Math.random() * 2600,
      duration: 6200 + Math.random() * 5200,
      drift: (Math.random() - 0.5) * 260,
      spin: 420 + Math.random() * 900,
      width: 7 + Math.random() * 7,
      height: 4 + Math.random() * 5,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    })),
  )
  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((piece, index) => (
        <span
          key={index}
          className="confetti-piece"
          style={
            {
              left: `${piece.left}%`,
              width: `${piece.width}px`,
              height: `${piece.height}px`,
              background: piece.color,
              animationDelay: `${piece.delay}ms`,
              animationDuration: `${piece.duration}ms`,
              '--drift': `${piece.drift}px`,
              '--spin': `${piece.spin}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

/** The year rolls digit by digit, like an odometer reaching midnight. */
function RollingYear({ from, to, reducedMotion }: { from: number; to: number; reducedMotion: boolean }) {
  const [rolled, setRolled] = useState(false)
  useEffect(() => {
    if (reducedMotion) return
    const id = window.setTimeout(() => setRolled(true), 800)
    return () => window.clearTimeout(id)
  }, [reducedMotion])

  const previous = String(from).split('')
  const next = String(to).split('')

  return (
    <p className="celebrate-year" aria-label={String(to)}>
      {next.map((digit, index) => {
        const before = previous[index] ?? digit
        const changes = before !== digit && !reducedMotion
        return (
          <span className="roll-slot" key={index} aria-hidden="true">
            <span
              className="roll-strip"
              style={changes ? { transform: rolled ? 'translateY(-50%)' : 'translateY(0)', transitionDelay: `${index * 150}ms` } : undefined}
            >
              <span>{changes ? before : digit}</span>
              <span>{digit}</span>
            </span>
          </span>
        )
      })}
    </p>
  )
}

/** Full-screen celebration shown at midnight (and in rehearsal) through 1 January. */
export function Celebration() {
  const { state, clock, closeCelebration, reducedMotion, muted, setMuted, grapes, toast } = useApp()
  const [playing, setPlaying] = useState(false)
  const [round, setRound] = useState(0)

  const twelveGrapes = state.settings.twelveGrapes
  const waitingForGrapes = twelveGrapes && grapes.active

  // Stop the music when the overlay closes.
  useEffect(() => () => stopAnthem(), [])

  // The music waits: for the 12 grapes (if enabled), then a short pause after the fireworks begin.
  useEffect(() => {
    if (waitingForGrapes) return
    const delay = twelveGrapes ? 1400 : reducedMotion ? 5500 : 13000
    const id = window.setTimeout(() => {
      if (startAnthem()) setPlaying(true)
    }, delay)
    return () => window.clearTimeout(id)
  }, [waitingForGrapes, twelveGrapes, reducedMotion])

  const toggleMusic = () => {
    if (playing) {
      stopAnthem()
      setPlaying(false)
      return
    }
    const start = () => {
      const ok = startAnthem()
      setPlaying(ok)
      if (!ok) toast('Sound is not available yet. Tap the screen once, then try again.')
    }
    if (muted) {
      setMuted(false)
      window.setTimeout(start, 90)
    } else {
      start()
    }
  }

  const name = state.name.trim()
  const stars = state.reflect.stars
  const statusText = playing
    ? '“Auld Lang Syne” is playing.'
    : reducedMotion
      ? 'Reduced motion is on: the show stays calm.'
      : 'Sound starts only when you tap, never on its own.'

  return (
    <div className="celebration" role="dialog" aria-modal="true" aria-label="Happy New Year">
      <div className="celebration-sky" aria-hidden="true" />
      <Fireworks key={round} active reducedMotion={reducedMotion} />
      {!reducedMotion && <Confetti count={44} />}

      <div className="celebration-top">
        <span className="celebration-live">
          <i aria-hidden="true" /> Midnight
        </span>
        <button
          type="button"
          className="btn-icon"
          onClick={() => setMuted(!muted)}
          aria-label={muted ? 'Turn sound on' : 'Mute sound'}
          aria-pressed={muted}
        >
          <Icon name={muted ? 'mute' : 'sound'} />
        </button>
      </div>

      <div className="celebration-inner">
        <RollingYear from={clock.targetYear - 1} to={clock.targetYear} reducedMotion={reducedMotion} />
        <h1 className="celebrate-title">
          Happy New Year{name ? ',' : ''}
          {name && <span className="celebrate-name"> {name}</span>}!
        </h1>
        {stars.length > 0 && (
          <p className="celebrate-stars">
            <Icon name="star" size={16} />
            {stars.length === 1 ? 'Your wish star is' : `Your ${stars.length} wish stars are`} lighting up the sky.
          </p>
        )}
        <div className="celebrate-music">
          <button type="button" className="btn" onClick={toggleMusic}>
            <Icon name={playing ? 'pause' : 'sound'} size={18} /> {playing ? 'Stop music' : 'Play Auld Lang Syne'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setRound((value) => value + 1)}>
            <Icon name="refresh" size={18} /> More fireworks
          </button>
        </div>
        <p className="celebrate-status" role="status">
          {statusText}
        </p>
        <button type="button" className="btn-link celebrate-close" onClick={closeCelebration}>
          Back to countdown
        </button>
      </div>
    </div>
  )
}
