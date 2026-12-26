import type { AppState } from '../types'
import { newYearTarget } from './time'

export const POSTER_WIDTH = 1080
export const POSTER_HEIGHT = 1350

const NUMBER_FONT = '"Bricolage Grotesque", "Inter", system-ui, sans-serif'
const TEXT_FONT = '"Inter", system-ui, sans-serif'

interface Star {
  x: number
  y: number
  r: number
  a: number
}

// Decorative stars live in the top band and in the side margins, clear of the text block.
const STAR_SPOTS: Star[] = [
  { x: 54, y: 64, r: 2.4, a: 0.8 },
  { x: 132, y: 112, r: 1.6, a: 0.55 },
  { x: 196, y: 58, r: 2, a: 0.7 },
  { x: 268, y: 132, r: 1.4, a: 0.5 },
  { x: 336, y: 70, r: 2.6, a: 0.85 },
  { x: 402, y: 116, r: 1.5, a: 0.5 },
  { x: 470, y: 48, r: 1.8, a: 0.6 },
  { x: 540, y: 104, r: 2.2, a: 0.7 },
  { x: 610, y: 54, r: 1.5, a: 0.55 },
  { x: 676, y: 128, r: 2.4, a: 0.8 },
  { x: 744, y: 66, r: 1.4, a: 0.5 },
  { x: 812, y: 110, r: 2, a: 0.7 },
  { x: 880, y: 52, r: 1.6, a: 0.6 },
  { x: 950, y: 118, r: 2.6, a: 0.85 },
  { x: 1022, y: 66, r: 1.6, a: 0.55 },
  { x: 44, y: 250, r: 1.5, a: 0.5 },
  { x: 1036, y: 270, r: 1.6, a: 0.55 },
  { x: 34, y: 470, r: 1.4, a: 0.45 },
  { x: 1044, y: 520, r: 1.8, a: 0.55 },
  { x: 42, y: 780, r: 1.6, a: 0.5 },
  { x: 1040, y: 840, r: 1.4, a: 0.45 },
  { x: 36, y: 1060, r: 1.5, a: 0.45 },
  { x: 1046, y: 1120, r: 1.6, a: 0.5 },
]

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const attempt = line ? `${line} ${word}` : word
    if (ctx.measureText(attempt).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = attempt
    }
  }
  if (line) lines.push(line)
  return lines
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath()
  for (let i = 0; i < 8; i += 1) {
    const angle = (Math.PI / 4) * i - Math.PI / 2
    const radius = i % 2 === 0 ? r : r * 0.32
    const px = x + Math.cos(angle) * radius
    const py = y + Math.sin(angle) * radius
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
}

/** Draw the shareable resolutions poster (1080 x 1350) on a canvas. */
export function drawPoster(canvas: HTMLCanvasElement, state: AppState): void {
  canvas.width = POSTER_WIDTH
  canvas.height = POSTER_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const W = POSTER_WIDTH
  const H = POSTER_HEIGHT
  const year = state.reflect.capsule ? new Date(Date.now()).getFullYear() + 1 : new Date().getFullYear() + 1

  // Background: deep navy into indigo.
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#070B1F')
  bg.addColorStop(0.62, '#11153A')
  bg.addColorStop(1, '#1B1F4A')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Warm glow near the top, as if midnight light were approaching.
  const glow = ctx.createRadialGradient(W / 2, 170, 20, W / 2, 170, 620)
  glow.addColorStop(0, 'rgba(239, 203, 122, 0.34)')
  glow.addColorStop(0.5, 'rgba(239, 203, 122, 0.1)')
  glow.addColorStop(1, 'rgba(239, 203, 122, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Pink ember on the right.
  const ember = ctx.createRadialGradient(930, 180, 0, 930, 180, 240)
  ember.addColorStop(0, 'rgba(255, 93, 143, 0.28)')
  ember.addColorStop(1, 'rgba(255, 93, 143, 0)')
  ctx.fillStyle = ember
  ctx.fillRect(600, 0, 480, 480)

  // Stars.
  for (const star of STAR_SPOTS) {
    ctx.fillStyle = `rgba(247, 248, 252, ${star.a})`
    drawStar(ctx, star.x, star.y, star.r * 2)
  }

  // Gold ball.
  const ball = ctx.createRadialGradient(W / 2 - 14, 136, 6, W / 2, 160, 54)
  ball.addColorStop(0, '#FFF8E4')
  ball.addColorStop(0.5, '#EFCB7A')
  ball.addColorStop(1, '#B9822F')
  ctx.save()
  ctx.shadowColor = 'rgba(239, 203, 122, 0.85)'
  ctx.shadowBlur = 70
  ctx.fillStyle = ball
  ctx.beginPath()
  ctx.arc(W / 2, 160, 44, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Header.
  ctx.textAlign = 'center'
  ctx.fillStyle = '#F7F8FC'
  ctx.font = `800 168px ${NUMBER_FONT}`
  ctx.fillText(String(year), W / 2, 372)
  ctx.fillStyle = '#EFCB7A'
  ctx.font = `600 30px ${TEXT_FONT}`
  ctx.fillText('M Y   R E S O L U T I O N S', W / 2, 432)

  // Divider.
  ctx.strokeStyle = 'rgba(239, 203, 122, 0.45)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(W / 2 - 70, 472)
  ctx.lineTo(W / 2 + 70, 472)
  ctx.stroke()

  // Resolutions.
  const resolutions = state.reflect.resolutions.slice(0, 8)
  if (resolutions.length === 0) {
    const fallback = state.reflect.word.trim()
      ? `In ${year}, my word is “${state.reflect.word.trim()}”.`
      : `More joy, more calm, more of what matters in ${year}.`
    ctx.fillStyle = 'rgba(247, 248, 252, 0.9)'
    ctx.font = `500 44px ${TEXT_FONT}`
    const lines = wrapLines(ctx, fallback, 840)
    lines.forEach((line, index) => ctx.fillText(line, W / 2, 580 + index * 62))
  } else {
    ctx.textAlign = 'left'
    let y = 548
    for (const [index, resolution] of resolutions.entries()) {
      ctx.fillStyle = '#EFCB7A'
      ctx.font = `700 40px ${NUMBER_FONT}`
      const number = String(index + 1).padStart(2, '0')
      ctx.fillText(number, 108, y)
      ctx.fillStyle = '#F7F8FC'
      ctx.font = `500 42px ${TEXT_FONT}`
      const lines = wrapLines(ctx, resolution.text, 790)
      const shown = lines.slice(0, 3)
      shown.forEach((line, lineIndex) => ctx.fillText(line, 184, y + lineIndex * 54))
      const step = shown.length * 54
      y += step + 46
      if (y > 1130) break
    }
  }

  // Footer: name and brand.
  ctx.textAlign = 'center'
  const name = state.name.trim()
  if (name) {
    ctx.fillStyle = '#EFCB7A'
    ctx.font = `600 40px ${NUMBER_FONT}`
    ctx.fillText(`— ${name}`, W / 2, 1216)
  }
  ctx.fillStyle = 'rgba(247, 248, 252, 0.55)'
  ctx.font = `500 24px ${TEXT_FONT}`
  ctx.fillText(`MIDNIGHT COMPANION · ${year}`, W / 2, 1290)

  // Suppress the unused-variable warning for newYearTarget-free builds.
  void newYearTarget
}

/** Render and download the poster PNG. */
export async function downloadPoster(state: AppState): Promise<void> {
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready
  } catch {
    // fonts API unavailable: draw with fallbacks
  }
  const canvas = document.createElement('canvas')
  drawPoster(canvas, state)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not draw the image on this device.')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `midnight-resolutions-${new Date().getFullYear() + 1}.png`
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}
