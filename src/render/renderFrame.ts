import type { Project } from '../model/schema'
import { slideModule } from '../slides/registry'
import type { Ctx } from '../slides/types'
import type { Theme } from '../themes/schema'
import { drawBackground } from './background'
import { makeContext } from './context'
import { progress } from './easing'
import { locate, slideSpans } from './timeline'

export interface RenderOptions {
  /** Draw only the slide at t, without the cross-fade from the previous one (single-slide exports). */
  isolated?: boolean
}

function drawSlide(ctx: Ctx, project: Project, theme: Theme, index: number, localT: number): void {
  const slide = project.slides[index]
  const rc = makeContext(project.size, theme, index)
  drawBackground(ctx, rc, localT)
  slideModule(slide).draw(ctx, slide, localT, rc)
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
  const { transition, transitionSeconds } = theme.motion
  const inTransition = !options.isolated && transition === 'fade' && at.index > 0 && at.local < transitionSeconds

  if (inTransition) {
    // Cross-fade: the previous slide's last frame underneath, the new slide fading in on top.
    const prev = slideSpans(project)[at.index - 1]
    drawSlide(ctx, project, theme, at.index - 1, prev.end - prev.start)
    ctx.save()
    ctx.globalAlpha = progress(at.local, 0, transitionSeconds)
    drawSlide(ctx, project, theme, at.index, at.local)
    ctx.restore()
  } else {
    drawSlide(ctx, project, theme, at.index, at.local)
  }
}
