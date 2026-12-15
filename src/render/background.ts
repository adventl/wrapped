import { pulseAt } from './anim'
import type { RenderContext } from './context'

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/** Small deterministic PRNG so decoration is the same on every frame and export. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function drawBackground(ctx: Ctx, rc: RenderContext, localT: number): void {
  const { width: W, height: H, theme } = rc
  const bgs = theme.colors.backgrounds
  const bg = bgs[rc.variant % bgs.length]

  // Gradients squeeze and stretch by up to this fraction as they breathe.
  const squeeze = theme.colors.backgroundPulse > 0 ? theme.colors.backgroundPulse * pulseAt(localT) : 0

  let fill: string | CanvasGradient
  if (bg.kind === 'solid' || bg.stops.length === 1) {
    fill = bg.stops[0]
  } else if (bg.kind === 'radial') {
    // The centre drifts in a slow circle.
    const drift = (theme.colors.backgroundDrift * localT * Math.PI) / 180
    const cx = W * bg.center[0] + Math.cos(drift) * W * 0.06
    const cy = H * bg.center[1] + Math.sin(drift) * H * 0.04
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W, H) * 0.75 * (1 - squeeze))
    bg.stops.forEach((c, i) => g.addColorStop(i / (bg.stops.length - 1), c))
    fill = g
  } else {
    const angle = ((bg.angle + theme.colors.backgroundDrift * localT) * Math.PI) / 180
    const dx = Math.sin(angle)
    const dy = -Math.cos(angle)
    const half = ((Math.abs(W * dx) + Math.abs(H * dy)) / 2) * (1 - squeeze)
    const g = ctx.createLinearGradient(W / 2 - dx * half, H / 2 - dy * half, W / 2 + dx * half, H / 2 + dy * half)
    bg.stops.forEach((c, i) => g.addColorStop(i / (bg.stops.length - 1), c))
    fill = g
  }
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, W, H)

  const deco = theme.decoration
  if (deco.kind === 'blobs' && deco.count > 0) {
    const rand = mulberry32(1000 + rc.variant * 7919)
    ctx.fillStyle = deco.color
    for (let i = 0; i < deco.count; i++) {
      const bx = rand() * W
      const by = rand() * H
      const r = (0.18 + rand() * 0.3) * W
      const phase = rand() * Math.PI * 2
      const speed = 0.25 + rand() * 0.35
      const x = bx + Math.sin(localT * speed + phase) * W * 0.04
      const y = by + Math.cos(localT * speed * 0.8 + phase) * H * 0.03
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (deco.kind === 'rules' && deco.count > 0) {
    // Thin lines from the left or right edge, kept in the margins above and below
    // the safe area so they never run through text.
    const rand = mulberry32(2000 + rc.variant * 7919)
    const { top, bottom } = rc.safe
    ctx.fillStyle = deco.color
    for (let i = 0; i < deco.count; i++) {
      const inTop = rand() < 0.5
      const y = inTop ? top * (0.2 + rand() * 0.6) : H - bottom * (0.2 + rand() * 0.6)
      const len = W * (0.3 + rand() * 0.7) * Math.min(1, localT / 0.8 + 0.2)
      ctx.fillRect(rand() < 0.5 ? 0 : W - len, y, len, 2)
    }
  }
}
