import { useEffect, useRef } from 'react'
import { playPop } from '../lib/audio'

const COLORS = ['#EFCB7A', '#FF5D8F', '#F7F8FC', '#FFD9A0', '#9FB4FF']

interface Particle {
  x: number
  y: number
  px: number
  py: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: string
  glitter: boolean
}

interface Rocket {
  x: number
  y: number
  vx: number
  vy: number
  ty: number
  color: string
  tail: { x: number; y: number }[]
}

interface Spark {
  x: number
  y: number
  vy: number
  life: number
  color: string
}

interface Flash {
  x: number
  y: number
  life: number
  color: string
}

interface FireworksProps {
  active: boolean
  reducedMotion: boolean
  intensity?: number
}

/** Canvas fireworks. Rockets rise, burst into glowing particles and fall with gravity. */
export function Fireworks({ active, reducedMotion, intensity = 1 }: FireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const reducedRef = useRef(reducedMotion)
  reducedRef.current = reducedMotion
  const intensityRef = useRef(intensity)
  intensityRef.current = intensity

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0
    let h = 0
    let raf = 0
    let particles: Particle[] = []
    let rockets: Rocket[] = []
    let sparks: Spark[] = []
    let flashes: Flash[] = []
    let launchIn = 0

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = canvas.clientWidth || window.innerWidth
      h = canvas.clientHeight || window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const scale = () => Math.min(1.5, Math.max(0.7, Math.min(w, h) / 800))

    const burst = (x: number, y: number, color: string) => {
      const s = scale()
      const calm = reducedRef.current
      const count = Math.round((calm ? 28 : 86) * intensityRef.current)
      const limit = calm ? 220 : 900
      for (let i = 0; i < count && particles.length < limit; i += 1) {
        const angle = Math.random() * Math.PI * 2
        const speed = (1.1 + Math.random() * Math.random() * 5.4) * s * (calm ? 0.55 : 1)
        const max = 52 + Math.random() * 46
        particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: max,
          max,
          size: (1.3 + Math.random() * 1.9) * s,
          color: Math.random() < 0.72 ? color : COLORS[Math.floor(Math.random() * COLORS.length)],
          glitter: Math.random() < 0.28,
        })
      }
      for (let i = 0; i < 8; i += 1) sparks.push({ x, y, vy: -0.3 - Math.random() * 1.2, life: 0, color })
      flashes.push({ x, y, life: 0, color })
      playPop()
    }

    const launch = () => {
      const calm = reducedRef.current
      const x = w * (0.14 + Math.random() * 0.72)
      const ty = h * (0.1 + Math.random() * 0.34)
      rockets.push({
        x,
        y: h + 8,
        vx: (w / 2 - x) * 0.0006 + (Math.random() - 0.5) * 0.5,
        vy: -(8.5 + Math.random() * 4) * scale() * (calm ? 0.7 : 1),
        ty,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        tail: [],
      })
    }

    launch()
    launchIn = 14

    let last = performance.now()
    const frame = (time: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(2.4, Math.max(0.2, (time - last) / 16.67))
      last = time
      const s = scale()
      const calm = reducedRef.current

      launchIn -= dt
      if (launchIn <= 0) {
        if (rockets.length < (calm ? 1 : 3) && particles.length < (calm ? 150 : 650)) launch()
        launchIn = calm ? 110 : 20 + Math.random() * 26
      }

      rockets = rockets.filter((rocket) => {
        rocket.tail.push({ x: rocket.x, y: rocket.y })
        if (rocket.tail.length > 7) rocket.tail.shift()
        rocket.x += rocket.vx * dt
        rocket.y += rocket.vy * dt
        rocket.vy *= 0.992
        if (rocket.y <= rocket.ty || rocket.vy > -0.8) {
          burst(rocket.x, Math.max(rocket.y, 20), rocket.color)
          return false
        }
        return true
      })

      const drag = Math.pow(0.972, dt)
      particles = particles.filter((p) => {
        p.px = p.x
        p.py = p.y
        p.vx *= drag
        p.vy = p.vy * drag + 0.05 * s * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.life -= dt
        return p.life > 0 && p.y < h + 40
      })

      sparks = sparks.filter((sp) => {
        sp.life += dt
        sp.y += sp.vy * dt * 1.6
        sp.vy += 0.008 * dt
        return sp.life < 46
      })
      flashes = flashes.filter((f) => {
        f.life += dt
        return f.life < 14
      })

      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'

      for (const f of flashes) {
        const alpha = Math.max(0, 0.22 * (1 - f.life / 14))
        const radius = 130 * s * (0.6 + f.life / 14)
        const gradient = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radius)
        gradient.addColorStop(0, f.color)
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.globalAlpha = alpha
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.arc(f.x, f.y, radius, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      for (const rocket of rockets) {
        ctx.globalAlpha = 0.85
        ctx.strokeStyle = rocket.color
        ctx.lineWidth = 2.2 * s
        ctx.beginPath()
        ctx.moveTo(rocket.x, rocket.y)
        for (let i = rocket.tail.length - 1; i >= 0; i -= 1) ctx.lineTo(rocket.tail[i].x, rocket.tail[i].y)
        ctx.stroke()
        ctx.globalAlpha = 1
        ctx.fillStyle = '#FFF6DC'
        ctx.beginPath()
        ctx.arc(rocket.x, rocket.y, 2.6 * s, 0, Math.PI * 2)
        ctx.fill()
      }

      for (const p of particles) {
        const remain = Math.max(0, Math.min(1, p.life / p.max))
        let alpha = remain * remain * 0.95
        if (p.glitter) alpha *= 0.55 + 0.45 * Math.abs(Math.sin(p.life * 0.9))
        ctx.globalAlpha = alpha
        ctx.strokeStyle = p.color
        ctx.lineWidth = p.size * (0.5 + remain * 0.5)
        ctx.beginPath()
        ctx.moveTo(p.px, p.py)
        ctx.lineTo(p.x, p.y)
        ctx.stroke()
      }
      ctx.globalAlpha = 1

      for (const sp of sparks) {
        ctx.globalAlpha = Math.max(0, 1 - sp.life / 46) * 0.7
        ctx.fillStyle = sp.color
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 1.4 * s, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      ctx.clearRect(0, 0, w, h)
    }
  }, [active])

  return <canvas ref={canvasRef} className="fireworks" aria-hidden="true" />
}
