import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppState, TabId } from '../types'
import { getClock, type Clock } from './time'
import { defaultState, loadState, parseBackup, saveState, STORAGE_KEY } from './storage'
import { playChime, playTick, setAudioMuted, unlockAudio } from './audio'

export const TAB_IDS: TabId[] = ['countdown', 'wishes', 'safety', 'party', 'reflect']

interface ToastMessage {
  id: number
  text: string
}

interface AppContextValue {
  state: AppState
  update: (recipe: (prev: AppState) => AppState) => void
  clock: Clock
  rehearsalEnd: number | null
  startRehearsal: () => void
  stopRehearsal: () => void
  partyMode: boolean
  enterPartyMode: () => void
  leavePartyMode: () => void
  celebration: { open: boolean }
  closeCelebration: () => void
  reopenCelebration: () => void
  grapes: { active: boolean; index: number; total: number }
  eatGrape: () => void
  skipGrapes: () => void
  reducedMotion: boolean
  muted: boolean
  setMuted: (next: boolean) => void
  tab: TabId
  setTab: (tab: TabId) => void
  toast: (text: string) => void
  toastMessage: ToastMessage | null
  importBackup: (text: string) => void
  eraseAll: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

function initialTab(): TabId {
  const hash = window.location.hash.replace('#', '')
  return (TAB_IDS as string[]).includes(hash) ? (hash as TabId) : 'countdown'
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const GRAPE_COUNT = 12

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const stateRef = useRef(state)
  stateRef.current = state

  const [now, setNow] = useState(() => Date.now())
  const [rehearsalEnd, setRehearsalEnd] = useState<number | null>(null)
  const [dismissedKey, setDismissedKey] = useState<string | null>(null)
  const [grape, setGrape] = useState<{ moment: string; index: number } | null>(null)
  const [partyMode, setPartyMode] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion)
  const [tab, setTabState] = useState<TabId>(initialTab)
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null)
  const toastTimer = useRef<number | null>(null)
  const toastId = useRef(0)

  /* ---------- persist ---------- */
  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    const flush = () => saveState(stateRef.current)
    window.addEventListener('pagehide', flush)
    window.addEventListener('visibilitychange', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      window.removeEventListener('visibilitychange', flush)
    }
  }, [])

  /* ---------- clock: recalculated from Date.now() on every tick ---------- */
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200)
    const wake = () => setNow(Date.now())
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('focus', wake)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('focus', wake)
    }
  }, [])

  const clock = useMemo(() => getClock(now, rehearsalEnd), [now, rehearsalEnd])

  /* ---------- reduced motion ---------- */
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  /* ---------- audio: mute sync, unlock on first gesture, final-10 tick ---------- */
  const muted = state.settings.muted
  useEffect(() => {
    setAudioMuted(muted)
  }, [muted])

  useEffect(() => {
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock, { passive: true })
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  useEffect(() => {
    if (clock.phase === 'finalTen') playTick()
  }, [clock.phase, clock.seconds])

  /* ---------- celebration + grapes ---------- */
  const celebrationOpen = clock.phase === 'celebrating' && dismissedKey !== clock.momentKey
  const momentKey = clock.momentKey
  const twelveGrapes = state.settings.twelveGrapes

  useEffect(() => {
    if (!celebrationOpen || !twelveGrapes) return
    setGrape((prev) => (prev && prev.moment === momentKey ? prev : { moment: momentKey, index: 0 }))
  }, [celebrationOpen, momentKey, twelveGrapes])

  const grapesActive = celebrationOpen && twelveGrapes && grape !== null && grape.moment === momentKey && grape.index < GRAPE_COUNT
  const grapeIndex = grapesActive && grape ? grape.index : 0

  const eatGrape = useCallback(() => {
    playChime()
    setGrape((prev) => (prev && prev.index < GRAPE_COUNT ? { ...prev, index: prev.index + 1 } : prev))
  }, [])

  const skipGrapes = useCallback(() => setGrape(null), [])

  const closeCelebration = useCallback(() => {
    setDismissedKey(momentKey)
    setGrape(null)
    setRehearsalEnd(null)
  }, [momentKey])

  const reopenCelebration = useCallback(() => {
    setDismissedKey(null)
    setRehearsalEnd(null)
  }, [])

  /* ---------- actions ---------- */
  const update = useCallback((recipe: (prev: AppState) => AppState) => setState(recipe), [])

  const startRehearsal = useCallback(() => {
    unlockAudio()
    setDismissedKey(null)
    setGrape(null)
    setRehearsalEnd(Date.now() + 60_000)
  }, [])

  const stopRehearsal = useCallback(() => {
    setRehearsalEnd(null)
    setDismissedKey(null)
    setGrape(null)
  }, [])

  const enterPartyMode = useCallback(() => {
    unlockAudio()
    setPartyMode(true)
  }, [])

  const leavePartyMode = useCallback(() => setPartyMode(false), [])

  const setMuted = useCallback((next: boolean) => {
    if (!next) unlockAudio()
    setAudioMuted(next)
    setState((prev) => ({ ...prev, settings: { ...prev.settings, muted: next } }))
  }, [])

  const setTab = useCallback((next: TabId) => {
    setTabState(next)
    if (window.location.hash !== `#${next}`) window.history.replaceState(null, '', `#${next}`)
    window.scrollTo({ top: 0 })
  }, [])

  const toast = useCallback((text: string) => {
    toastId.current += 1
    setToastMessage({ id: toastId.current, text })
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 3400)
  }, [])

  const importBackup = useCallback(
    (text: string) => {
      const next = parseBackup(text)
      setState(next)
      toast('Backup restored')
    },
    [toast],
  )

  const eraseAll = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    setState(defaultState())
    setToastMessage(null)
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      update,
      clock,
      rehearsalEnd,
      startRehearsal,
      stopRehearsal,
      partyMode,
      enterPartyMode,
      leavePartyMode,
      celebration: { open: celebrationOpen },
      closeCelebration,
      reopenCelebration,
      grapes: { active: grapesActive, index: grapeIndex, total: GRAPE_COUNT },
      eatGrape,
      skipGrapes,
      reducedMotion,
      muted,
      setMuted,
      tab,
      setTab,
      toast,
      toastMessage,
      importBackup,
      eraseAll,
    }),
    [
      state,
      update,
      clock,
      rehearsalEnd,
      startRehearsal,
      stopRehearsal,
      partyMode,
      enterPartyMode,
      leavePartyMode,
      celebrationOpen,
      closeCelebration,
      reopenCelebration,
      grapesActive,
      grapeIndex,
      eatGrape,
      skipGrapes,
      reducedMotion,
      muted,
      setMuted,
      tab,
      setTab,
      toast,
      toastMessage,
      importBackup,
      eraseAll,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used inside AppProvider')
  return value
}
