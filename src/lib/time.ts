export const DAY_MS = 86_400_000
export const HOUR_MS = 3_600_000
export const MINUTE_MS = 60_000

export type Phase = 'countdown' | 'finalMinute' | 'finalTen' | 'celebrating'

export interface Clock {
  now: number
  /** The year midnight belongs to: 2027 for 1 Jan 2027 00:00. */
  targetYear: number
  /** Local timestamp of midnight (00:00 on 1 January of targetYear). */
  target: number
  remainingMs: number
  days: number
  hours: number
  minutes: number
  seconds: number
  totalSeconds: number
  phase: Phase
  /** 0 to 1: how close midnight is. The sky uses it for stars, glow and movement. */
  warmth: number
  /** Identifies the midnight moment, so the celebration opens once per moment. */
  momentKey: string
  /** True while the one-minute rehearsal is running. */
  rehearsal: boolean
  /** Local-time label of midnight, for example "Fri, 1 Jan · 00:00". */
  midnightLabel: string
  /** The device time zone, for example "America/New York". */
  zoneLabel: string
}

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/** Local timestamp of 00:00 on 1 January of the given year. */
export function newYearTarget(year: number): number {
  return new Date(year, 0, 1, 0, 0, 0, 0).getTime()
}

export function deviceZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    return zone ? zone.replace(/_/g, ' ') : 'Local time'
  } catch {
    return 'Local time'
  }
}

function midnightLabel(ms: number): string {
  const date = new Date(ms)
  const day = date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
  return `${day} · 00:00`
}

/**
 * Compute the countdown from the clock on every call, never from a running total,
 * so it stays correct after the phone sleeps or the tab was in the background.
 * PASS `rehearsalEnd` to pretend midnight arrives at that timestamp (last minute runs first).
 */
export function getClock(now: number, rehearsalEnd: number | null = null): Clock {
  const zoneLabel = deviceZone()
  const date = new Date(now)
  const year = date.getFullYear()

  let targetYear: number
  let target: number
  let phase: Phase
  let remainingMs: number
  let momentKey: string

  if (rehearsalEnd !== null) {
    targetYear = year + 1
    target = rehearsalEnd
    remainingMs = Math.max(0, rehearsalEnd - now)
    phase = remainingMs === 0 ? 'celebrating' : remainingMs <= 10_000 ? 'finalTen' : 'finalMinute'
    momentKey = `rehearsal-${rehearsalEnd}`
  } else {
    const startOfYear = newYearTarget(year)
    const startOfNextYear = newYearTarget(year + 1)
    const endOfNewYearsDay = new Date(year, 0, 2, 0, 0, 0, 0).getTime()
    if (now >= startOfYear && now < endOfNewYearsDay) {
      // 1 January: stay in celebration mode all day, even after a reload.
      targetYear = year
      target = startOfYear
      remainingMs = 0
      phase = 'celebrating'
      momentKey = `newyear-${year}`
    } else {
      targetYear = year + 1
      target = startOfNextYear
      remainingMs = startOfNextYear - now
      phase = remainingMs <= 10_000 ? 'finalTen' : remainingMs <= MINUTE_MS ? 'finalMinute' : 'countdown'
      momentKey = `newyear-${targetYear}`
    }
  }

  const totalSeconds = Math.ceil(remainingMs / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const warmth = phase === 'celebrating' ? 1 : clamp01(1 - remainingMs / DAY_MS)

  return {
    now,
    targetYear,
    target,
    remainingMs,
    days,
    hours,
    minutes,
    seconds,
    totalSeconds,
    phase,
    warmth,
    momentKey,
    rehearsal: rehearsalEnd !== null,
    midnightLabel: midnightLabel(target),
    zoneLabel,
  }
}

/** Offset of a time zone at an instant: zone time minus UTC, in milliseconds. */
function zoneOffsetAt(ms: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(ms))
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return asUtc - Math.floor(ms / 1000) * 1000
}

/** UTC timestamp of 00:00 on 1 January of `year` in the given time zone (DST-correct). */
export function zonedNewYearUtc(year: number, timeZone: string): number {
  const utcMidnight = Date.UTC(year, 0, 1, 0, 0, 0)
  let guess = utcMidnight
  for (let pass = 0; pass < 2; pass += 1) {
    guess = utcMidnight - zoneOffsetAt(guess, timeZone)
  }
  return guess
}

/** Local date and time of an instant, for example "Dec 31, 2026, 19:00". */
export function formatLocalDateTime(ms: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ms))
}

/**
 * When the time capsule unlocks: the next 31 December 00:00 in local time
 * (31 December of this year while it is still ahead, otherwise next year).
 */
export function nextCapsuleUnlock(now: number): number {
  const year = new Date(now).getFullYear()
  const thisYear = new Date(year, 11, 31, 0, 0, 0, 0).getTime()
  if (thisYear > now) return thisYear
  return new Date(year + 1, 11, 31, 0, 0, 0, 0).getTime()
}
