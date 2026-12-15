import { SIZES, type Offsets, type SizeId } from '../model/schema'
import type { Ctx } from '../slides/types'
import type { Theme } from '../themes/schema'

export interface Safe {
  top: number
  right: number
  bottom: number
  left: number
}

export interface RenderContext {
  width: number
  height: number
  /** Content stays inside these margins (Instagram draws its UI over 9:16 edges). */
  safe: Safe
  theme: Theme
  /** Position of the segment (intro, slide or outro) in the story; varies backgrounds and decoration. */
  variant: number
  /** Decoded images by asset id. A missing id draws a placeholder. */
  images: Images
  /** Where the user dragged the segment's elements. */
  offsets: Offsets
  /** When given, every draggable element drawn records its box here (the preview hit-tests them). */
  hits?: Hit[]
}

/** A draggable element's box as drawn, and how far it is moved from its default place, in canvas px. */
export interface Hit {
  key: string
  x: number
  y: number
  w: number
  h: number
  dx: number
  dy: number
}

export type Images = Readonly<Record<string, ImageBitmap>>

export function safeArea(size: SizeId): Safe {
  // 9:16 margins are estimates, to check against the current Instagram UI.
  if (size === '9:16') return { top: 250, right: 90, bottom: 340, left: 90 }
  return { top: 100, right: 100, bottom: 100, left: 100 }
}

export function makeContext(
  size: SizeId,
  theme: Theme,
  variant: number,
  images: Images,
  offsets: Offsets,
  hits?: Hit[],
): RenderContext {
  const { width, height } = SIZES[size]
  return { width, height, safe: safeArea(size), theme, variant, images, offsets, hits }
}

export function safeWidth(rc: { width: number; safe: Safe }): number {
  return rc.width - rc.safe.left - rc.safe.right
}

export function safeHeight(rc: { height: number; safe: Safe }): number {
  return rc.height - rc.safe.top - rc.safe.bottom
}

/** Keeps v in [lo, hi]; if the element is too big to fit, it isn't moved. */
function clampMove(v: number, lo: number, hi: number): number {
  return lo > hi ? 0 : Math.min(Math.max(v, lo), hi)
}

/**
 * Draws a draggable element moved by its stored offset, kept inside the safe area.
 * `box` is where the element sits by default; animations play relative to the moved place.
 */
export function drawPlaced(ctx: Ctx, rc: RenderContext, key: string, box: { x: number; y: number; w: number; h: number }, draw: () => void): void {
  const { width: W, height: H, safe } = rc
  const o = rc.offsets[key] ?? { x: 0, y: 0 }
  const dx = clampMove(o.x * safeWidth(rc), safe.left - box.x, W - safe.right - box.x - box.w)
  const dy = clampMove(o.y * safeHeight(rc), safe.top - box.y, H - safe.bottom - box.y - box.h)
  rc.hits?.push({ key, x: box.x + dx, y: box.y + dy, w: box.w, h: box.h, dx, dy })
  ctx.save()
  ctx.translate(dx, dy)
  draw()
  ctx.restore()
}
