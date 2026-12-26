import type {
  AppState,
  ChecklistItem,
  EmergencyContact,
  Guest,
  ReflectState,
  Resolution,
  SafetyState,
  Template,
  TimelineItem,
  WishContact,
  WishStar,
} from '../types'

export const STORAGE_KEY = 'midnight-companion'

export const DEFAULT_TEMPLATES: Template[] = [
  { id: 'tpl-warm', text: 'Happy New Year, {name}! Grateful for you every single day. May {year} bring you joy, health and a thousand small reasons to smile. 🥂' },
  { id: 'tpl-short', text: 'Happy New Year, {name}! Wishing you a bright, bold and beautiful {year}. ✨' },
  { id: 'tpl-funny', text: '{name}! New year, same me, better snacks. Thanks for making {lastYear} so fun. Happy New Year! 🎉' },
  { id: 'tpl-near', text: 'To {name}, near or far: you are one of my favourite people. Here is to more laughs, longer talks and unforgettable memories in {year}. Happy New Year! ❤️' },
]

export const DEFAULT_SHARE_MESSAGE =
  "I'm out for New Year's Eve. Heading to {place}. My plan: {plan}. I'll message you when I'm home. If you don't hear from me by 01:00, please call or check on me."

export const DEFAULT_HOME_MESSAGE = "I'm home safe. 🏡 Happy New Year!"

export const DEFAULT_TIMELINE: TimelineItem[] = [
  { id: 'tl-1', time: '19:00', title: 'Guests arrive, welcome drinks' },
  { id: 'tl-2', time: '20:00', title: 'Dinner is served' },
  { id: 'tl-3', time: '21:30', title: 'Games: charades and questions' },
  { id: 'tl-4', time: '23:00', title: 'Dessert, music and photos' },
  { id: 'tl-5', time: '23:55', title: 'Fill the glasses · 12 Grapes' },
  { id: 'tl-6', time: '00:00', title: 'Midnight toast and fireworks' },
]

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: 'cl-1', text: 'Shop for food and drinks', done: false },
  { id: 'cl-2', text: 'Chill the drinks and buy ice', done: false },
  { id: 'cl-3', text: 'Glasses, flutes and plates out', done: false },
  { id: 'cl-4', text: 'Playlist ready and speaker charged', done: false },
  { id: 'cl-5', text: 'Sparklers, candles and lighter', done: false },
  { id: 'cl-6', text: 'Confirm rides home for guests', done: false },
]

export function defaultSafety(): SafetyState {
  return {
    contacts: [],
    rideName: '',
    ridePhone: '',
    driver: '',
    meetingPoint: '',
    shareMessage: DEFAULT_SHARE_MESSAGE,
    homeMessage: DEFAULT_HOME_MESSAGE,
  }
}

export function defaultReflect(): ReflectState {
  return { proud: '', hard: '', grateful: '', word: '', resolutions: [], stars: [], capsule: null }
}

export function defaultState(): AppState {
  return {
    version: 1,
    name: '',
    settings: { muted: false, twelveGrapes: false },
    templates: DEFAULT_TEMPLATES.map((template) => ({ ...template })),
    contacts: [],
    safety: defaultSafety(),
    party: {
      timeline: DEFAULT_TIMELINE.map((item) => ({ ...item })),
      guests: [],
      checklist: DEFAULT_CHECKLIST.map((item) => ({ ...item })),
      shopping: { guests: 8, drinksPerGuest: 3, nonAlcPercent: 35 },
    },
    reflect: defaultReflect(),
  }
}

/* ---------- validation helpers ---------- */

type Obj = Record<string, unknown>
const isObj = (value: unknown): value is Obj => typeof value === 'object' && value !== null && !Array.isArray(value)
const str = (value: unknown, fallback = ''): string => (typeof value === 'string' ? value : fallback)
const num = (value: unknown, fallback: number): number => (typeof value === 'number' && Number.isFinite(value) ? value : fallback)
const bool = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback)
const arr = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const listOf = <T,>(value: unknown, map: (item: Obj) => T | null): T[] =>
  arr(value)
    .filter(isObj)
    .map(map)
    .filter((item): item is T => item !== null)

/** Turn unknown parsed JSON (or saved state) into a safe, complete AppState. */
export function hydrate(raw: unknown): AppState {
  const base = defaultState()
  if (!isObj(raw)) return base

  const settings = isObj(raw.settings) ? raw.settings : {}
  const safety = isObj(raw.safety) ? raw.safety : {}
  const party = isObj(raw.party) ? raw.party : {}
  const shopping = isObj(party.shopping) ? party.shopping : {}
  const reflect = isObj(raw.reflect) ? raw.reflect : {}
  const capsule = isObj(reflect.capsule) ? reflect.capsule : null

  const templates = listOf<Template>(raw.templates, (item) => {
    const text = str(item.text)
    return text.trim() ? { id: str(item.id, `tpl-${Math.random().toString(36).slice(2, 9)}`), text } : null
  })

  const contacts = listOf<WishContact>(raw.contacts, (item) => {
    const name = str(item.name).trim()
    const phone = str(item.phone).trim()
    if (!name && !phone) return null
    return {
      id: str(item.id, `c-${Math.random().toString(36).slice(2, 9)}`),
      name,
      phone,
      channel: item.channel === 'sms' ? 'sms' : 'whatsapp',
      message: str(item.message),
      cityId: str(item.cityId),
    }
  })

  const emergency = listOf<EmergencyContact>(safety.contacts, (item) => {
    const name = str(item.name).trim()
    const phone = str(item.phone).trim()
    if (!name && !phone) return null
    return { id: str(item.id, `e-${Math.random().toString(36).slice(2, 9)}`), label: str(item.label, 'Contact'), name, phone }
  })

  const guests = listOf<Guest>(party.guests, (item) => {
    const name = str(item.name).trim()
    if (!name) return null
    const status = item.status === 'maybe' || item.status === 'no' ? item.status : 'yes'
    return { id: str(item.id, `g-${Math.random().toString(36).slice(2, 9)}`), name, status }
  })

  const resolutions = listOf<Resolution>(reflect.resolutions, (item) => {
    const text = str(item.text).trim()
    return text ? { id: str(item.id, `r-${Math.random().toString(36).slice(2, 9)}`), text } : null
  })

  const stars = listOf<WishStar>(reflect.stars, (item) => {
    const text = str(item.text).trim()
    if (!text) return null
    return {
      id: str(item.id, `s-${Math.random().toString(36).slice(2, 9)}`),
      text,
      x: Math.min(96, Math.max(4, num(item.x, 50))),
      y: Math.min(88, Math.max(8, num(item.y, 40))),
      createdAt: num(item.createdAt, Date.now()),
    }
  })

  return {
    version: 1,
    name: str(raw.name),
    settings: { muted: bool(settings.muted, false), twelveGrapes: bool(settings.twelveGrapes, false) },
    templates: templates.length ? templates : base.templates,
    contacts,
    safety: {
      contacts: emergency,
      rideName: str(safety.rideName),
      ridePhone: str(safety.ridePhone),
      driver: str(safety.driver),
      meetingPoint: str(safety.meetingPoint),
      shareMessage: str(safety.shareMessage, DEFAULT_SHARE_MESSAGE) || DEFAULT_SHARE_MESSAGE,
      homeMessage: str(safety.homeMessage, DEFAULT_HOME_MESSAGE) || DEFAULT_HOME_MESSAGE,
    },
    party: {
      timeline: listOf<TimelineItem>(party.timeline, (item) => {
        const title = str(item.title).trim()
        return title ? { id: str(item.id, `tl-${Math.random().toString(36).slice(2, 9)}`), time: str(item.time, '20:00'), title } : null
      }),
      guests,
      checklist: listOf<ChecklistItem>(party.checklist, (item) => {
        const text = str(item.text).trim()
        return text ? { id: str(item.id, `cl-${Math.random().toString(36).slice(2, 9)}`), text, done: bool(item.done, false) } : null
      }),
      shopping: {
        guests: Math.min(500, Math.max(0, Math.round(num(shopping.guests, 8)))),
        drinksPerGuest: Math.min(20, Math.max(0, num(shopping.drinksPerGuest, 3))),
        nonAlcPercent: Math.min(100, Math.max(0, num(shopping.nonAlcPercent, 35))),
      },
    },
    reflect: {
      proud: str(reflect.proud),
      hard: str(reflect.hard),
      grateful: str(reflect.grateful),
      word: str(reflect.word),
      resolutions,
      stars,
      capsule:
        capsule && str(capsule.text).trim()
          ? {
              text: str(capsule.text),
              sealedAt: num(capsule.sealedAt, Date.now()),
              unlocksAt: num(capsule.unlocksAt, Date.now()),
            }
          : null,
    },
  }
}

/* ---------- persistence ---------- */

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    return hydrate(JSON.parse(raw))
  } catch {
    return defaultState()
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage full or blocked: the app keeps working in memory for this session.
  }
}

/** Download the whole state as a JSON backup file. */
export function downloadBackup(state: AppState): void {
  const payload = { app: 'midnight-companion', exportedAt: new Date().toISOString(), state }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `midnight-companion-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Read a JSON backup (our own format or a bare state) and return a clean state. Throws a readable error. */
export function parseBackup(text: string): AppState {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON. Choose a backup file exported from Midnight Companion.')
  }
  if (!isObj(parsed)) throw new Error('That file does not contain a Midnight Companion backup.')
  const candidate = isObj(parsed.state) ? parsed.state : parsed
  if (parsed.app !== undefined && parsed.app !== 'midnight-companion') {
    throw new Error('That backup comes from a different app.')
  }
  if (!isObj(candidate) || !('party' in candidate || 'reflect' in candidate || 'safety' in candidate || 'contacts' in candidate)) {
    throw new Error('That file does not contain a Midnight Companion backup.')
  }
  return hydrate(candidate)
}
