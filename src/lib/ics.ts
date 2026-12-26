export interface IcsEvent {
  uid: string
  title: string
  description?: string
  start: Date
  durationMinutes?: number
  alarmMinutesBefore?: number
}

/** iCalendar timestamp in UTC: 20270101T050000Z */
function icsTime(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

/** Fold content lines at 75 octets, as RFC 5545 requires. */
function fold(line: string): string {
  const out: string[] = []
  let current = ''
  let bytes = 0
  for (const char of line) {
    const size = new TextEncoder().encode(char).length
    const limit = out.length === 0 ? 75 : 74
    if (bytes + size > limit) {
      out.push(current)
      current = ''
      bytes = 0
    }
    current += char
    bytes += size
  }
  out.push(current)
  return out.join('\r\n ')
}

/** Build an .ics calendar file with one VEVENT per entry. */
export function buildIcs(events: IcsEvent[]): string {
  const stamp = icsTime(new Date())
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Midnight Companion//New Year\'s Eve//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Midnight Companion',
  ]
  for (const event of events) {
    const end = new Date(event.start.getTime() + (event.durationMinutes ?? 15) * 60_000)
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${event.uid}@midnight-companion`)
    lines.push(`DTSTAMP:${stamp}`)
    lines.push(`DTSTART:${icsTime(event.start)}`)
    lines.push(`DTEND:${icsTime(end)}`)
    lines.push(`SUMMARY:${escapeText(event.title)}`)
    if (event.description) lines.push(`DESCRIPTION:${escapeText(event.description)}`)
    if (event.alarmMinutesBefore !== undefined) {
      lines.push('BEGIN:VALARM')
      lines.push('ACTION:DISPLAY')
      lines.push(`DESCRIPTION:${escapeText(event.title)}`)
      lines.push(`TRIGGER:-PT${Math.max(0, Math.round(event.alarmMinutesBefore))}M`)
      lines.push('END:VALARM')
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

/** Offer the calendar file as a download. */
export function downloadIcs(filename: string, ics: string): void {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.ics') ? filename : `${filename}.ics`
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}
