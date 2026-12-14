import type { Project } from '../model/schema'
import type { Images } from '../render/context'
import type { RenderOptions } from '../render/renderFrame'
import { slideSpans, storyDuration } from '../render/timeline'
import type { Theme } from '../themes/schema'

/**
 * Video exports run at a fixed frame rate, independent of how fast the device
 * renders. The preview's "final frame" of a slide is one frame at this rate
 * before its end.
 */
export const FPS = 60
/** GIFs run at a lower frame rate, and by default a smaller width, to keep files small. */
export const GIF_FPS = 15
export const GIF_WIDTHS = [540, 1080] as const

/** A stretch of the story to export: [start, end) in story seconds. */
export interface Clip {
  project: Project
  theme: Theme
  start: number
  end: number
  render: RenderOptions
  /** Music already mixed to the clip's length (see audio/mix.ts). */
  audio?: AudioBuffer
}

export function storyClip(project: Project, theme: Theme, images: Images = {}): Clip {
  return { project, theme, start: 0, end: storyDuration(project), render: { images } }
}

/** One slide on its own, with no cross-fade from the slide before it. */
export function slideClip(project: Project, theme: Theme, index: number, images: Images = {}): Clip {
  const span = slideSpans(project)[index]
  return { project, theme, start: span.start, end: span.end, render: { isolated: true, images } }
}

export function clipDuration(clip: Clip): number {
  return clip.end - clip.start
}

/** Story times of each frame of the clip at `fps`. The last frame is one frame before `end`. */
export function frameTimes(clip: Clip, fps: number): number[] {
  const count = Math.max(1, Math.round(clipDuration(clip) * fps))
  return Array.from({ length: count }, (_, i) => clip.start + i / fps)
}
