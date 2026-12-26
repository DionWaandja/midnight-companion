// Every sound is synthesised with the Web Audio API: no audio files, no network.
// Sound starts only after a user gesture calls unlockAudio(). Every play function is a no-op
// while muted, before the first unlock, or when the browser has no Web Audio support.

let ctx: AudioContext | null = null
let master: GainNode | null = null
let muted = false
let unlocked = false
let noiseBuffer: AudioBuffer | null = null
let anthemBus: GainNode | null = null

const MASTER_LEVEL = 0.85

function ensureContext(): AudioContext | null {
  if (ctx) return ctx
  const Ctor: typeof AudioContext | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  try {
    ctx = new Ctor()
  } catch {
    return null
  }
  master = ctx.createGain()
  master.gain.value = muted ? 0 : MASTER_LEVEL
  master.connect(ctx.destination)
  return ctx
}

/** Call from a tap or click. Creates/resumes the audio context. */
export function unlockAudio(): void {
  const c = ensureContext()
  if (!c) return
  unlocked = true
  if (c.state === 'suspended') void c.resume()
}

export function setAudioMuted(next: boolean): void {
  muted = next
  if (master && ctx) master.gain.setTargetAtTime(next ? 0 : MASTER_LEVEL, ctx.currentTime, 0.03)
}

/** The context when sound is allowed right now, otherwise null. */
function live(): AudioContext | null {
  if (!unlocked || muted || !ctx || !master) return null
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function noise(c: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer
  const buffer = c.createBuffer(1, c.sampleRate, c.sampleRate)
  const data = buffer.getChannelData(0)
  let seed = 1234567
  for (let i = 0; i < data.length; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    data[i] = (seed / 0xffffffff) * 2 - 1
  }
  noiseBuffer = buffer
  return buffer
}

function sine(c: AudioContext, at: number, freq: number, dur: number, vol: number, dest: AudioNode, attack = 0.01): void {
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, at)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  osc.connect(gain).connect(dest)
  osc.start(at)
  osc.stop(at + dur + 0.05)
}

/** Firework burst: filtered noise crack plus a low thump. */
export function playPop(): void {
  const c = live()
  if (!c || !master) return
  const t = c.currentTime + 0.01

  const src = c.createBufferSource()
  src.buffer = noise(c)
  const band = c.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 0.7
  band.frequency.setValueAtTime(2200, t)
  band.frequency.exponentialRampToValueAtTime(320, t + 0.35)
  const crack = c.createGain()
  crack.gain.setValueAtTime(0.0001, t)
  crack.gain.exponentialRampToValueAtTime(0.5, t + 0.012)
  crack.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
  src.connect(band).connect(crack).connect(master)
  src.start(t)
  src.stop(t + 0.55)

  const thump = c.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(120, t)
  thump.frequency.exponentialRampToValueAtTime(42, t + 0.25)
  const thumpGain = c.createGain()
  thumpGain.gain.setValueAtTime(0.35, t)
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3)
  thump.connect(thumpGain).connect(master)
  thump.start(t)
  thump.stop(t + 0.32)
}

/** Soft bell for each of the 12 grapes. */
export function playChime(): void {
  const c = live()
  if (!c || !master) return
  const t = c.currentTime + 0.005
  sine(c, t, 1318.5, 0.9, 0.22, master)
  sine(c, t, 1975.5, 0.6, 0.08, master)
  sine(c, t, 659.3, 1.1, 0.1, master)
}

/** Short clock tick for the final ten seconds. */
export function playTick(): void {
  const c = live()
  if (!c || !master) return
  const t = c.currentTime + 0.005
  sine(c, t, 880, 0.09, 0.2, master, 0.004)
  sine(c, t, 1760, 0.05, 0.06, master, 0.004)
}

/** Stop the instrumental, if it is playing. */
export function stopAnthem(): void {
  if (!anthemBus || !ctx) return
  const bus = anthemBus
  anthemBus = null
  bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08)
  window.setTimeout(() => {
    try {
      bus.disconnect()
    } catch {
      // already disconnected
    }
  }, 900)
}

export function isAnthemPlaying(): boolean {
  return anthemBus !== null
}

type Beat = readonly [number, number]
const G4 = 67
const C4 = 60
const D4 = 62
const E4 = 64
const G5 = 79
const A5 = 81
const C5 = 72
const D5 = 74
const E5 = 76

// "Auld Lang Syne" (traditional, public domain), in C major. Format: [MIDI note, beats].
// Pickup, first line, second line, then the chorus an octave higher as a finale.
const PHRASE: Beat[] = [
  [G4, 1],
  [C4, 1], [C4, 1], [C4, 1], [E4, 1],
  [D4, 1], [C4, 1], [D4, 1], [E4, 2],
  [C4, 1], [C4, 1], [E4, 1], [G4, 1],
  [G4, 1], [69, 1], [G4, 1], [E4, 2],
  [D4, 1], [C4, 1], [D4, 1], [E4, 1],
  [D4, 1], [C4, 1], [D4, 1], [C4, 3],
]
const CHORUS: Beat[] = [
  [G5, 1],
  [C5, 1], [C5, 1], [C5, 1], [E5, 1],
  [D5, 1], [C5, 1], [D5, 1], [E5, 2],
  [C5, 1], [C5, 1], [E5, 1], [G5, 1],
  [G5, 1], [A5, 1], [G5, 1], [E5, 2],
  [D5, 1], [C5, 1], [D5, 1], [E5, 1],
  [D5, 1], [C5, 1], [D5, 1], [C5, 3],
]
const MELODY: Beat[] = [...PHRASE, ...PHRASE, ...CHORUS]
const BEAT = 0.52
// Chords as MIDI notes: C, F, C, G, C, F, G, C (each bar is 4 beats).
const CHORDS: number[][] = [
  [48, 55, 60, 64],
  [53, 57, 60, 65],
  [48, 55, 60, 64],
  [43, 55, 59, 62],
  [48, 55, 60, 64],
  [53, 57, 60, 65],
  [43, 55, 59, 62],
  [48, 55, 60, 64],
]

function midi(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12)
}

/** Start the instrumental "Auld Lang Syne". Returns false when sound is not available. */
export function startAnthem(): boolean {
  stopAnthem()
  const c = live()
  if (!c || !master) return false

  const bus = c.createGain()
  bus.gain.value = 1
  bus.connect(master)
  anthemBus = bus
  const t0 = c.currentTime + 0.12

  // Melody: a soft triangle lead with a filtered octave shimmer.
  let at = t0
  for (const [note, beats] of MELODY) {
    const dur = beats * BEAT
    const freq = midi(note)
    for (const [type, detune, vol] of [
      ['triangle', 0, 0.2],
      ['sine', 1200, 0.05],
    ] as const) {
      const osc = c.createOscillator()
      const gain = c.createGain()
      const filter = c.createBiquadFilter()
      osc.type = type
      osc.frequency.setValueAtTime(freq * 2, at)
      osc.detune.value = detune
      filter.type = 'lowpass'
      filter.frequency.value = 2400
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(vol, at + 0.04)
      gain.gain.setValueAtTime(vol, at + Math.max(0.06, dur * 0.72))
      gain.gain.exponentialRampToValueAtTime(0.0001, at + dur * 0.98)
      osc.connect(filter).connect(gain).connect(bus)
      osc.start(at)
      osc.stop(at + dur + 0.05)
    }
    at += dur
  }

  // Pad and bass follow the chord cycle.
  const totalBeats = MELODY.reduce((sum, [, beats]) => sum + beats, 0)
  const bars = Math.ceil(totalBeats / 4)
  for (let bar = 0; bar < bars; bar += 1) {
    const chord = CHORDS[bar % CHORDS.length]
    const start = t0 + bar * 4 * BEAT
    const dur = 4 * BEAT
    for (const note of chord) {
      const osc = c.createOscillator()
      const gain = c.createGain()
      const filter = c.createBiquadFilter()
      osc.type = 'sawtooth'
      osc.frequency.value = midi(note)
      osc.detune.value = -6
      filter.type = 'lowpass'
      filter.frequency.value = 900
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.03, start + 0.25)
      gain.gain.setValueAtTime(0.03, start + dur * 0.8)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
      osc.connect(filter).connect(gain).connect(bus)
      osc.start(start)
      osc.stop(start + dur + 0.05)
    }
    // Bass: root of the chord an octave lower.
    const bass = c.createOscillator()
    const bassGain = c.createGain()
    bass.type = 'sine'
    bass.frequency.value = midi(chord[0] - 12)
    bassGain.gain.setValueAtTime(0.0001, start)
    bassGain.gain.exponentialRampToValueAtTime(0.16, start + 0.06)
    bassGain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
    bass.connect(bassGain).connect(bus)
    bass.start(start)
    bass.stop(start + dur + 0.05)
  }

  // Free the bus a little after the last note.
  const end = t0 + totalBeats * BEAT + 1.5
  window.setTimeout(() => {
    if (anthemBus === bus) {
      anthemBus = null
      try {
        bus.disconnect()
      } catch {
        // already disconnected
      }
    }
  }, (end - c.currentTime) * 1000)
  return true
}
