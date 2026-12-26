import { useEffect, useRef } from 'react'

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  pink: boolean
  size: number
}

/** Sparkler mode: drag across the screen to draw glowing trails that cool into falling sparks. */
export function Sparkler({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0
    let h = 0
    let raf = 0
    let sparks: Spark[] = []
    let pointer: { x: number; y: number } | null = null
    let last: { x: number; y: number } | null = null

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const local = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }
    const onDown = (event: PointerEvent) => {
      try {
        canvas.setPointerCapture(event.pointerId)
      } catch {
        // capture is optional
      }
      pointer = local(event)
      last = pointer
    }
    const onMove = (event: PointerEvent) => {
      if (!pointer) return
      pointer = local(event)
    }
    const onUp = () => {
      pointer = null
      last = null
    }

    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('pointerleave', onUp)

    const emitSpark = (x: number, y: number) => {
      const angle = Math.random() * Math.PI * 2
      const speed = 0.5 + Math.random() * 2.2
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        life: 0,
        max: 18 + Math.random() * 22,
        pink: Math.random() < 0.3,
        size: 1 + Math.random() * 1.8,
      })
    }

    const frame = () => {
      raf = requestAnimationFrame(frame)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0, 0, 0, 0.09)'
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'

      if (pointer && last) {
        const dx = pointer.x - last.x
        const dy = pointer.y - last.y
        const dist = Math.hypot(dx, dy)
        if (dist > 0.5) {
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(last.x, last.y)
          ctx.lineTo(pointer.x, pointer.y)
          ctx.strokeStyle = 'rgba(205, 176, 125, 0.45)'
          ctx.lineWidth = 10
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(last.x, last.y)
          ctx.lineTo(pointer.x, pointer.y)
          ctx.strokeStyle = 'rgba(251, 243, 226, 0.92)'
          ctx.lineWidth = 3
          ctx.stroke()
          const steps = Math.min(6, Math.max(1, Math.ceil(dist / 6)))
          for (let i = 0; i < steps; i += 1) emitSpark(last.x + (dx * i) / steps, last.y + (dy * i) / steps)
          const glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 26)
          glow.addColorStop(0, 'rgba(243, 239, 230, 0.5)')
          glow.addColorStop(1, 'rgba(205, 176, 125, 0)')
          ctx.fillStyle = glow
          ctx.beginPath()
          ctx.arc(pointer.x, pointer.y, 26, 0, Math.PI * 2)
          ctx.fill()
          last = pointer
        }
      }

      sparks = sparks.filter((spark) => spark.life < spark.max)
      for (const spark of sparks) {
        spark.life += 1
        spark.vy += 0.045
        spark.vx *= 0.985
        spark.vy *= 0.985
        spark.x += spark.vx
        spark.y += spark.vy
        const alpha = Math.max(0, 1 - spark.life / spark.max)
        ctx.fillStyle = spark.pink ? `rgba(243, 239, 230, ${alpha})` : `rgba(205, 176, 125, ${alpha})`
        ctx.beginPath()
        ctx.arc(spark.x, spark.y, spark.size * (0.6 + alpha * 0.6), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerleave', onUp)
    }
  }, [])

  return (
    <div className="sparkler-overlay" role="dialog" aria-modal="true" aria-label="Sparkler mode">
      <canvas ref={canvasRef} className="sparkler-canvas" />
      <div className="sparkler-bar">
        <div>
          <p className="eyebrow">Sparkler mode</p>
          <p className="sparkler-hint">Drag your finger or mouse across the sky to draw glowing trails.</p>
        </div>
        <button type="button" className="btn" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  )
}
