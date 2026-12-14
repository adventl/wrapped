import type { Project } from '../model/schema'
import { slideModule } from '../slides/registry'
import type { Ctx } from '../slides/types'
import type { Theme } from '../themes/schema'
import { drawBackground } from './background'
import { drawIntro, drawOutro } from './cards'
import { makeContext, type Images } from './context'
import { progress } from './easing'
import { locate, segments, type Segment } from './timeline'

export interface RenderOptions {
  /** Draw only the segment at t, without the cross-fade from the previous one (single-slide exports). */
  isolated?: boolean
  /** Decoded images by asset id. */
  images?: Images
}

function drawSegment(ctx: Ctx, project: Project, theme: Theme, segment: Segment, localT: number, images: Images): void {
  const rc = makeContext(project.size, theme, segment.position, images)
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
  const inTransition = !options.isolated && transition === 'fade' && segment.position > 0 && local < transitionSeconds

  if (inTransition) {
    // Cross-fade: the previous segment's last frame underneath, the new one fading in on top.
    const prev = segments(project)[segment.position - 1]
    drawSegment(ctx, project, theme, prev, prev.end - prev.start, images)
    ctx.save()
    ctx.globalAlpha = progress(local, 0, transitionSeconds)
    drawSegment(ctx, project, theme, segment, local, images)
    ctx.restore()
  } else {
    drawSegment(ctx, project, theme, segment, local, images)
  }
}
