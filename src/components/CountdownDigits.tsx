import { Fragment } from 'react'
import type { Clock } from '../lib/time'

interface CountdownDigitsProps {
  clock: Clock
  variant?: 'hero' | 'party'
}

/** The countdown hero: every digit sits in a fixed-width slot so nothing jitters. */
export function CountdownDigits({ clock, variant = 'hero' }: CountdownDigitsProps) {
  const groups = [
    { key: 'days', value: clock.days, label: clock.days === 1 ? 'Day' : 'Days', count: Math.max(2, String(clock.days).length) },
    { key: 'hours', value: clock.hours, label: 'Hours', count: 2 },
    { key: 'minutes', value: clock.minutes, label: 'Minutes', count: 2 },
    { key: 'seconds', value: clock.seconds, label: 'Seconds', count: 2 },
  ]
  const label = `${clock.days} days, ${clock.hours} hours, ${clock.minutes} minutes and ${clock.seconds} seconds until midnight`
  const classes = [
    'cd',
    `cd--${variant}`,
    clock.phase === 'finalMinute' ? 'cd--minute' : '',
    clock.phase === 'finalTen' ? 'cd--final' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes} role="timer" aria-label={label}>
      {groups.map((group, groupIndex) => {
        const text = String(group.value).padStart(group.count, '0')
        return (
          <Fragment key={group.key}>
            {groupIndex > 0 && (
              <span className="cd-colon" aria-hidden="true">
                <i />
                <i />
              </span>
            )}
            <div className="cd-group">
              <div className="cd-digits" aria-hidden="true">
                {text.split('').map((digit, slotIndex) => (
                  <span className="cd-slot" key={`${slotIndex}-${digit}`}>
                    <span className="cd-digit">{digit}</span>
                  </span>
                ))}
              </div>
              <span className="cd-label" aria-hidden="true">
                {group.label}
              </span>
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}
