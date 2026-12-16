import type { Background } from '../model/schema'
import { pulseAt } from './anim'
import type { Ctx, RenderContext } from './context'

/** The gradient slowly turns by this many degrees per second. */
const DRIFT = 6
/** As it breathes, the gradient squeezes and stretches by up to this fraction. */
const PULSE = 0.25

export function drawBackground(ctx: Ctx, bg: Background, rc: RenderContext, localT: number): void {
  const { width: W, height: H } = rc
  if (bg.colors.length === 1) {
    ctx.fillStyle = bg.colors[0]
  } else {
    const squeeze = PULSE * pulseAt(localT)
    const angle = ((bg.angle + DRIFT * localT) * Math.PI) / 180
    const dx = Math.sin(angle)
    const dy = -Math.cos(angle)
    const half = ((Math.abs(W * dx) + Math.abs(H * dy)) / 2) * (1 - squeeze)
    const g = ctx.createLinearGradient(W / 2 - dx * half, H / 2 - dy * half, W / 2 + dx * half, H / 2 + dy * half)
    bg.colors.forEach((c, i) => g.addColorStop(i / (bg.colors.length - 1), c))
    ctx.fillStyle = g
  }
  ctx.fillRect(0, 0, W, H)
}
