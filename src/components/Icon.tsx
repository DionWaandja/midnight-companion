export type IconName =
  | 'countdown'
  | 'wishes'
  | 'safety'
  | 'party'
  | 'reflect'
  | 'sound'
  | 'mute'
  | 'pause'
  | 'plus'
  | 'trash'
  | 'download'
  | 'upload'
  | 'play'
  | 'close'
  | 'check'
  | 'phone'
  | 'share'
  | 'location'
  | 'sparkler'
  | 'calendar'
  | 'expand'
  | 'star'
  | 'refresh'
  | 'send'

const PATHS: Record<IconName, string[]> = {
  countdown: ['M12 13a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M12 8v5l3 2', 'M9 2h6'],
  wishes: ['M21 3 10.5 13.5', 'M21 3l-6.5 18-4-8.5L2 8.5 21 3z'],
  safety: ['M12 3l7 3v5.2c0 4.8-2.9 7.9-7 9.8-4.1-1.9-7-5-7-9.8V6l7-3z', 'M9 12l2.2 2.2L15 10.4'],
  party: ['M11 4l1.7 4.6L17 10l-4.3 1.4L11 16l-1.7-4.6L5 10l4.3-1.4L11 4z', 'M18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z'],
  reflect: ['M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z'],
  sound: ['M4 9v6h4l5 4V5L8 9H4z', 'M16.5 8.5a5 5 0 0 1 0 7', 'M19 6a8.5 8.5 0 0 1 0 12'],
  mute: ['M4 9v6h4l5 4V5L8 9H4z', 'M17 9l4 6', 'M21 9l-4 6'],
  pause: ['M8 5v14', 'M16 5v14'],
  plus: ['M12 5v14', 'M5 12h14'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13'],
  download: ['M12 4v11', 'M7 11l5 5 5-5', 'M5 20h14'],
  upload: ['M12 20V9', 'M7 13l5-5 5 5', 'M5 4h14'],
  play: ['M8 5l11 7-11 7V5z'],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  phone: [
    'M5 4h4l2 5-2.6 1.5a12 12 0 0 0 5.1 5.1L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  ],
  share: ['M12 15V4', 'M8 8l4-4 4 4', 'M5 13v6h14v-6'],
  location: ['M12 21s7-6.2 7-11.5A7 7 0 1 0 5 9.5C5 14.8 12 21 12 21z', 'M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
  sparkler: ['M12 3v4', 'M12 17v4', 'M3 12h4', 'M17 12h4', 'M5.6 5.6l2.8 2.8', 'M15.6 15.6l2.8 2.8', 'M18.4 5.6l-2.8 2.8', 'M8.4 15.6l-2.8 2.8', 'M12 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z'],
  calendar: ['M4 6h16v15H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  expand: ['M4 9V4h5', 'M20 9V4h-5', 'M4 15v5h5', 'M20 15v5h-5'],
  star: ['M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6L12 16.8 6.6 19.6l1.2-6L3.3 9.4l6.1-.8L12 3z'],
  refresh: ['M4 12a8 8 0 0 1 14-5.3L20 9', 'M20 4v5h-5', 'M20 12a8 8 0 0 1-14 5.3L4 15', 'M4 20v-5h5'],
  send: ['M21 3 10.5 13.5', 'M21 3l-6.5 18-4-8.5L2 8.5 21 3z'],
}

interface IconProps {
  name: IconName
  size?: number
}

export function Icon({ name, size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
