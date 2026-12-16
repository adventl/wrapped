import type { Project } from '../model/schema'

/** One slide's stretch of the story, in seconds. */
export interface SlideSpan {
  index: number
  start: number
  end: number
}

export function slideSpans(project: Project): SlideSpan[] {
  let t = 0
  return project.slides.map((s, index) => {
    const span = { index, start: t, end: t + s.duration }
    t += s.duration
    return span
  })
}

export function storyDuration(project: Project): number {
  return slideSpans(project).at(-1)?.end ?? 0
}

/** The slide shown at time t, and the time inside it. t is clamped to the story. */
export function locate(project: Project, t: number): { span: SlideSpan; local: number } | null {
  const all = slideSpans(project)
  const last = all.at(-1)
  if (!last) return null
  const tc = Math.max(0, Math.min(t, last.end))
  const span = all.find((s) => tc < s.end) ?? last
  return { span, local: Math.min(tc, span.end) - span.start }
}
