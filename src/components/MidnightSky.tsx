import { useEffect, useRef } from 'react'

interface MidnightSkyProps {
  /** 0 to 1: how close midnight is. More stars, brighter glow and more movement as it rises. */
  warmth: number
  /** 0 to 1 while the gold ball descends in the final minute, null otherwise. */
  ballProgress: number | null
  reducedMotion: boolean
  paused: boolean
}

interface Star {
  x: number
  y: number
  r: number
  phase: number
  speed: number
  drift: number
  tint: number
}

interface Meteor {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
}

function starCount(warmth: number): number {
  return Math.round(70 + 250 * warmth)
}

function makeStars(count: number, warmth: number): Star[] {
  const stars: Star[] = []
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: Math.random(),
      y: Math.random() * 0.84,
      r: 0.4 + Math.random() * 1.5 * (0.55 + warmth * 0.75),
      phase: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 1.8 + warmth * 1.6,
      drift: (Math.random() - 0.5) * (0.6 + warmth * 3.4),
      tint: Math.random(),
    })
  }
  return stars
}

export function MidnightSky({ warmth, ballProgress, reducedMotion, paused }: MidnightSkyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const warmthRef = useRef(warmth)
  warmthRef.current = warmth
  const reducedRef = useRef(reducedMotion)
  reducedRef.current = reducedMotion
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const redrawRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0
    let h = 0
    let stars: Star[] = []
    const meteors: Meteor[] = []
    let meteorIn = 2500
    let raf = 0
    let last = performance.now()

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      stars = makeStars(starCount(warmthRef.current), warmthRef.current)
      if (reducedRef.current) draw(0)
    }

    const draw = (dt: number) => {
      const warm = warmthRef.current
      const wanted = starCount(warm)
      if (stars.length !== wanted) stars = makeStars(wanted, warm)
      ctx.clearRect(0, 0, w, h)

      if (dt > 0) {
        for (const star of stars) {
          star.x += (star.drift * dt) / 1000 / w
          star.phase += (star.speed * dt) / 1000
          if (star.x > 1.02) star.x = -0.02
          if (star.x < -0.02) star.x = 1.02
        }
        meteorIn -= dt
        if (warm > 0.3 && meteorIn <= 0 && meteors.length < 2) {
          const speed = 0.55 + Math.random() * 0.45
          meteors.push({
            x: w * (0.25 + Math.random() * 0.75),
            y: h * (0.04 + Math.random() * 0.3),
            vx: -0.62 * speed * w * 0.001,
            vy: 0.3 * speed * w * 0.001,
            life: 0,
            max: 800 + Math.random() * 400,
          })
          meteorIn = 5000 - warm * 3200 + Math.random() * 2500
        }
      }

      for (const star of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(star.phase)
        ctx.globalAlpha = (0.32 + 0.42 * warm) * twinkle + 0.08
        ctx.fillStyle = star.tint < 0.72 ? '#F7F8FC' : star.tint < 0.9 ? '#EFCB7A' : '#FFB3C9'
        ctx.beginPath()
        ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      for (let i = meteors.length - 1; i >= 0; i -= 1) {
        const m = meteors[i]
        m.life += dt
        m.x += m.vx * dt
        m.y += m.vy * dt
        const a = Math.max(0, 1 - m.life / m.max)
        const tailX = m.x - m.vx * 120
        const tailY = m.y - m.vy * 120
        const gradient = ctx.createLinearGradient(m.x, m.y, tailX, tailY)
        gradient.addColorStop(0, `rgba(255, 246, 220, ${0.85 * a})`)
        gradient.addColorStop(1, 'rgba(255, 246, 220, 0)')
        ctx.strokeStyle = gradient
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(m.x, m.y)
        ctx.lineTo(tailX, tailY)
        ctx.stroke()
        if (m.life >= m.max) meteors.splice(i, 1)
      }
    }

    redrawRef.current = () => draw(0)
    resize()
    window.addEventListener('resize', resize)

    const frame = (time: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(80, time - last)
      last = time
      if (pausedRef.current) return
      if (!reducedRef.current) draw(dt)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      redrawRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // With reduced motion the sky is redrawn once when the hour changes, never animated.
  useEffect(() => {
    if (reducedMotion) redrawRef.current?.()
  }, [warmth, reducedMotion])

  const top = ballProgress === null ? 4 : 4 + ballProgress * 54

  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={canvasRef} className="sky-stars" />
      <div className="sky-glow" style={{ opacity: 0.25 + warmth * 0.75 }} />
      <div
        className={`sky-ball ${ballProgress !== null ? 'is-visible' : ''} ${reducedMotion ? 'is-still' : ''}`}
        style={{ top: `${top}%`, opacity: ballProgress === null ? 0 : 0.45 + ballProgress * 0.55 }}
      />
    </div>
  )
}
