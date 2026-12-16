import type { Project } from '../model/schema'
import type { Ctx } from './context'
import { drawBackground } from './background'
import { makeContext, type Hit, type Images } from './context'
import { drawElements } from './elements'
import { progress } from './easing'
import { locate, slideSpans, type SlideSpan } from './timeline'

export interface RenderOptions {
  /**
   * Draw only the slide at t, without the transition from the previous one
   * (single-slide exports, and the paused preview at a slide's start).
   */
  isolated?: boolean
  /** Decoded images by asset id. */
  images?: Images
  /** Collects the boxes of the elements of the slide at t. */
  hits?: Hit[]
}

/** Seconds each slide takes to fade in over the one before. */
const TRANSITION_SECONDS = 0.4

function drawSlide(ctx: Ctx, project: Project, span: SlideSpan, localT: number, images: Images, hits?: Hit[]): void {
  const slide = project.slides[span.index]
  const rc = makeContext(project.size, images, hits)
  drawBackground(ctx, slide.background, rc, localT)
  drawElements(ctx, slide, localT, rc)
}

/**
 * Draws the story at time t (seconds). Pure: the same inputs always give the
 * same pixels, so preview and export share it. The canvas must already have the
 * project's pixel size.
 */
export function renderFrame(ctx: Ctx, project: Project, t: number, options: RenderOptions = {}): void {
  const at = locate(project, t)
  if (!at) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    return
  }
  const { span, local } = at
  const images = options.images ?? {}

  if (!options.isolated && span.index > 0 && local < TRANSITION_SECONDS) {
    // The previous slide's last frame underneath, the new one fading in on top.
    const prev = slideSpans(project)[span.index - 1]
    drawSlide(ctx, project, prev, prev.end - prev.start, images)
    ctx.save()
    ctx.globalAlpha = progress(local, 0, TRANSITION_SECONDS)
    drawSlide(ctx, project, span, local, images, options.hits)
    ctx.restore()
  } else {
    drawSlide(ctx, project, span, local, images, options.hits)
  }
}
