import { SIZES, type SizeId } from '../model/schema'

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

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
  /** Decoded images by asset id. A missing id draws a placeholder. */
  images: Images
  /** When given, every element drawn records its box here (the preview hit-tests them). */
  hits?: Hit[]
}

/** An element's box as drawn, in canvas px, and its anchor as drawn, in fractions of the safe area (see TextElement). */
export interface Hit {
  id: string
  x: number
  y: number
  w: number
  h: number
  anchor: { x: number; y: number }
}

export type Images = Readonly<Record<string, ImageBitmap>>

export function safeArea(size: SizeId): Safe {
  // 9:16 margins are estimates, to check against the current Instagram UI.
  if (size === '9:16') return { top: 250, right: 90, bottom: 340, left: 90 }
  return { top: 100, right: 100, bottom: 100, left: 100 }
}

export function makeContext(
  size: SizeId,
  images: Images,
  hits?: Hit[],
): RenderContext {
  const { width, height } = SIZES[size]
  return { width, height, safe: safeArea(size), images, hits }
}

export function safeWidth(rc: { width: number; safe: Safe }): number {
  return rc.width - rc.safe.left - rc.safe.right
}

export function safeHeight(rc: { height: number; safe: Safe }): number {
  return rc.height - rc.safe.top - rc.safe.bottom
}
