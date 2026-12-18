import type { Background, Speed } from '../model/schema'
import { pulseAt } from './anim'
import type { Ctx, RenderContext } from './context'
import { drawCover } from './image'
import { drawPattern } from './pattern'

/** At normal speed, the gradient turns by this many degrees per second. */
const DRIFT = 6
/** As it breathes, the gradient squeezes and stretches by up to this fraction. */
const PULSE = 0.25
/** How much faster than normal each speed turns or breathes (carousels use it too). */
export const SPEED: Record<Speed, number> = { off: 0, slow: 0.5, normal: 1, fast: 2 }

/** Ripple: this many soft rings at a time, each taking RIPPLE_SECONDS to spread from the centre to the corners and fade. */
const RIPPLE_RINGS = 3
const RIPPLE_SECONDS = 4
/** Half the ring's width, in px, and its opacity as it leaves the centre. */
const RIPPLE_WIDTH = 60
const RIPPLE_OPACITY = 0.35

/** Grain: a tile of random grey pixels, laid over the card at this opacity. */
const GRAIN_TILE = 256
const GRAIN_OPACITY = 0.12

export function drawBackground(ctx: Ctx, bg: Background, rc: RenderContext, localT: number): void {
  const { width: W, height: H } = rc
  const photo = bg.photo ? rc.images[bg.photo] : undefined
  if (photo) {
    drawCover(ctx, photo, 0, 0, W, H)
    ctx.fillStyle = `rgba(0, 0, 0, ${bg.dim})`
  } else {
    ctx.fillStyle = gradientFill(ctx, bg, W, H, localT)
  }
  ctx.fillRect(0, 0, W, H)
  drawPattern(ctx, bg.pattern, bg.colors.map((stop) => stop.color), W, H, localT)
  if (bg.effects.includes('ripple')) drawRipple(ctx, W, H, localT)
  if (bg.effects.includes('grain')) drawGrain(ctx, W, H)
}

function gradientFill(ctx: Ctx, bg: Background, W: number, H: number, localT: number): string | CanvasGradient {
  if (bg.colors.length === 1) return bg.colors[0].color
  const squeeze = PULSE * pulseAt(localT * SPEED[bg.breathe])
  let g: CanvasGradient
  if (bg.kind === 'radial') {
    g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, (Math.hypot(W, H) / 2) * (1 - squeeze))
  } else {
    const angle = ((bg.angle + DRIFT * SPEED[bg.turn] * localT) * Math.PI) / 180
    const dx = Math.sin(angle)
    const dy = -Math.cos(angle)
    const half = ((Math.abs(W * dx) + Math.abs(H * dy)) / 2) * (1 - squeeze)
    g = ctx.createLinearGradient(W / 2 - dx * half, H / 2 - dy * half, W / 2 + dx * half, H / 2 + dy * half)
  }
  for (const stop of bg.colors) g.addColorStop(stop.at, stop.color)
  return g
}

/** Soft white rings that spread out from the centre and fade, on a loop. */
function drawRipple(ctx: Ctx, W: number, H: number, localT: number): void {
  const reach = Math.hypot(W, H) / 2 + RIPPLE_WIDTH
  for (let i = 0; i < RIPPLE_RINGS; i++) {
    const phase = (localT / RIPPLE_SECONDS + i / RIPPLE_RINGS) % 1
    const r = phase * reach
    const inner = Math.max(r - RIPPLE_WIDTH, 0)
    const g = ctx.createRadialGradient(W / 2, H / 2, inner, W / 2, H / 2, r + RIPPLE_WIDTH)
    const alpha = RIPPLE_OPACITY * (1 - phase)
    g.addColorStop(0, 'rgba(255, 255, 255, 0)')
    g.addColorStop((r - inner) / (r + RIPPLE_WIDTH - inner), `rgba(255, 255, 255, ${alpha})`)
    g.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
}

let grainTile: OffscreenCanvas | undefined

/** The same grain tile every time (a fixed seed), so exports match the preview. */
function grain(): OffscreenCanvas {
  if (grainTile) return grainTile
  grainTile = new OffscreenCanvas(GRAIN_TILE, GRAIN_TILE)
  const tileCtx = grainTile.getContext('2d')!
  const pixels = tileCtx.createImageData(GRAIN_TILE, GRAIN_TILE)
  let seed = 1
  for (let i = 0; i < pixels.data.length; i += 4) {
    // A small linear congruential generator: random enough for noise, and repeatable.
    seed = (seed * 1664525 + 1013904223) >>> 0
    const v = seed >>> 24
    pixels.data.set([v, v, v, 255], i)
  }
  tileCtx.putImageData(pixels, 0, 0)
  return grainTile
}

/** A subtle, still noise texture over the whole card. */
function drawGrain(ctx: Ctx, W: number, H: number): void {
  ctx.save()
  ctx.globalAlpha *= GRAIN_OPACITY
  ctx.globalCompositeOperation = 'overlay'
  ctx.fillStyle = ctx.createPattern(grain(), 'repeat')!
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}
