import { SIZES, type SizeId } from '../model/schema'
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
}

export type Images = Readonly<Record<string, ImageBitmap>>

export function safeArea(size: SizeId): Safe {
  // 9:16 margins are estimates, to check against the current Instagram UI.
  if (size === '9:16') return { top: 250, right: 90, bottom: 340, left: 90 }
  return { top: 100, right: 100, bottom: 100, left: 100 }
}

export function makeContext(size: SizeId, theme: Theme, variant: number, images: Images): RenderContext {
  const { width, height } = SIZES[size]
  return { width, height, safe: safeArea(size), theme, variant, images }
}
