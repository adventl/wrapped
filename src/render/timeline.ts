import type { Project } from '../model/schema'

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
  return project.slides.reduce((sum, s) => sum + s.duration, 0)
}

/** The slide shown at time t, and the time inside it. t is clamped to the story. */
export function locate(project: Project, t: number): { index: number; local: number } | null {
  const spans = slideSpans(project)
  if (spans.length === 0) return null
  const total = spans[spans.length - 1].end
  const tc = Math.max(0, Math.min(t, total))
  for (const sp of spans) {
    if (tc < sp.end) return { index: sp.index, local: tc - sp.start }
  }
  const last = spans[spans.length - 1]
  return { index: last.index, local: last.end - last.start }
}
