import type { Project } from '../model/schema'
import { slideModule } from '../slides/registry'
import type { Ctx } from '../slides/types'
import type { Theme } from '../themes/schema'
import { drawBackground } from './background'
import { drawIntro, drawOutro } from './cards'
import { makeContext, type Hit, type Images } from './context'
import { easings, progress } from './easing'
import { locate, segments, type Segment } from './timeline'

export interface RenderOptions {
  /**
   * Draw only the segment at t, without the transition from the previous one
   * (single-slide exports, and the paused preview at a slide's start).
   */
  isolated?: boolean
  /** Decoded images by asset id. */
  images?: Images
  /** Collects the boxes of the draggable elements of the segment at t. */
  hits?: Hit[]
}

/** The intro, outro or slide a segment shows. */
export function segmentCard(project: Project, segment: Segment) {
  if (segment.kind === 'intro') return project.intro
  if (segment.kind === 'outro') return project.outro
  return project.slides[segment.index]
}

function drawSegment(
  ctx: Ctx,
  project: Project,
  theme: Theme,
  segment: Segment,
  localT: number,
  images: Images,
  hits?: Hit[],
): void {
  const card = segmentCard(project, segment)
  const rc = makeContext(project.size, theme, segment.position, images, card.offsets, hits)
  drawBackground(ctx, rc, localT)
  if (segment.kind === 'intro') drawIntro(ctx, project.intro, localT, rc)
  else if (segment.kind === 'outro') drawOutro(ctx, project.outro, localT, rc)
  else {
    const slide = project.slides[segment.index]
    slideModule(slide).draw(ctx, slide, localT, rc)
  }
}

/**
 * Draws the story at time t (seconds). Pure: the same inputs always give the
 * same pixels, so preview and export share it. The canvas must already have the
 * project's pixel size.
 */
export function renderFrame(ctx: Ctx, project: Project, theme: Theme, t: number, options: RenderOptions = {}): void {
  const at = locate(project, t)
  if (!at) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    return
  }
  const { segment, local } = at
  const images = options.images ?? {}
  const { transition, transitionSeconds } = theme.motion
  const inTransition = !options.isolated && transition !== 'none' && segment.position > 0 && local < transitionSeconds

  if (inTransition) {
    // The previous segment's last frame underneath, the new one entering on top.
    const prev = segments(project)[segment.position - 1]
    drawSegment(ctx, project, theme, prev, prev.end - prev.start, images)
    const p = progress(local, 0, transitionSeconds)
    const eased = easings.easeOutCubic(p)
    const { width: W, height: H } = ctx.canvas
    ctx.save()
    ctx.globalAlpha = p
    if (transition === 'slideUp') ctx.translate(0, (1 - eased) * H * 0.2)
    if (transition === 'zoom') {
      const scale = 1.12 - 0.12 * eased
      ctx.translate(W / 2, H / 2)
      ctx.scale(scale, scale)
      ctx.translate(-W / 2, -H / 2)
    }
    drawSegment(ctx, project, theme, segment, local, images, options.hits)
    ctx.restore()
  } else {
    drawSegment(ctx, project, theme, segment, local, images, options.hits)
  }
}
