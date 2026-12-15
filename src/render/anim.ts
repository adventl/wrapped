import { createTimeline, engine } from 'animejs'
import type { Theme } from '../themes/schema'
import type { Ctx } from '../slides/types'
import { clamp01 } from './easing'

// The renderer counts time in seconds, so anime.js does too.
engine.timeUnit = 's'

/**
 * A paused anime.js timeline for tweening plain values. Draw code builds one each
 * frame and seeks it to the frame's time, so preview and export get the exact same
 * values, and a slide whose settings just changed never uses an old timeline.
 */
export function pausedTimeline(ease: (x: number) => number) {
  return createTimeline({ autoplay: false, defaults: { ease } })
}

type Entrance = Theme['motion']['entrance']

/**
 * How text and items enter, per theme. Each moves from (dx, dy) px away and from
 * `scale` towards full size, with its own anime.js ease; back and elastic eases
 * overshoot, which gives the bounce. Without an ease, the theme's easing is used.
 */
const ENTRANCES: Record<Entrance, { dx: number; dy: number; scale: number; ease?: string }> = {
  rise: { dx: 0, dy: 30, scale: 1 },
  slide: { dx: -140, dy: 0, scale: 1, ease: 'outBack(1.4)' },
  pop: { dx: 0, dy: 0, scale: 0.4, ease: 'outBack(2.2)' },
}

/** Tween params that take `k` from 0 to 1 with the entrance's ease. */
export function entranceTween(entrance: Entrance, duration: number) {
  const { ease } = ENTRANCES[entrance]
  return { k: [0, 1], duration, ...(ease && { ease }) }
}

/**
 * Draws an element `k` of the way through its entrance (k may overshoot 1).
 * It scales around (ax, ay), and fades in as k goes 0 → 1.
 */
export function drawEntering(ctx: Ctx, entrance: Entrance, k: number, ax: number, ay: number, draw: () => void): void {
  const { dx, dy, scale } = ENTRANCES[entrance]
  const s = scale + (1 - scale) * k
  ctx.save()
  ctx.globalAlpha *= clamp01(k)
  ctx.translate(ax + dx * (1 - k), ay + dy * (1 - k))
  ctx.scale(s, s)
  ctx.translate(-ax, -ay)
  draw()
  ctx.restore()
}

/** Seconds for the background to breathe in or out once. */
const PULSE_SECONDS = 2.5

/** Goes 0 → 1 → 0 and so on, smoothly, at `t` seconds: for looping background motion. */
export function pulseAt(t: number): number {
  const p = { k: 0 }
  createTimeline({ autoplay: false, loop: true, alternate: true })
    .add(p, { k: [0, 1], duration: PULSE_SECONDS, ease: 'inOutSine' })
    .seek(t)
  return p.k
}
