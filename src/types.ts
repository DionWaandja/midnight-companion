export type Channel = 'whatsapp' | 'sms'

export interface WishContact {
  id: string
  name: string
  phone: string
  channel: Channel
  message: string
  cityId: string
}

export interface Template {
  id: string
  text: string
}

export interface EmergencyContact {
  id: string
  label: string
  name: string
  phone: string
}

export interface SafetyState {
  contacts: EmergencyContact[]
  rideName: string
  ridePhone: string
  driver: string
  meetingPoint: string
  shareMessage: string
  homeMessage: string
}

export interface TimelineItem {
  id: string
  time: string
  title: string
}

export interface Guest {
  id: string
  name: string
  status: 'yes' | 'maybe' | 'no'
}

export interface ChecklistItem {
  id: string
  text: string
  done: boolean
}

export interface ShoppingPrefs {
  guests: number
  drinksPerGuest: number
  nonAlcPercent: number
}

export interface PartyState {
  timeline: TimelineItem[]
  guests: Guest[]
  checklist: ChecklistItem[]
  shopping: ShoppingPrefs
}

export interface Resolution {
  id: string
  text: string
}

export interface WishStar {
  id: string
  text: string
  x: number
  y: number
  createdAt: number
}

export interface TimeCapsule {
  text: string
  sealedAt: number
  unlocksAt: number
}

export interface ReflectState {
  proud: string
  hard: string
  grateful: string
  word: string
  resolutions: Resolution[]
  stars: WishStar[]
  capsule: TimeCapsule | null
}

export interface AppState {
  version: 1
  name: string
  settings: {
    muted: boolean
    twelveGrapes: boolean
  }
  templates: Template[]
  contacts: WishContact[]
  safety: SafetyState
  party: PartyState
  reflect: ReflectState
}

export type TabId = 'countdown' | 'wishes' | 'safety' | 'party' | 'reflect'
