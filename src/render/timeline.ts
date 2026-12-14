import type { Project } from '../model/schema'
import { slideModule } from '../slides/registry'

/** Seconds the intro and outro cards last. */
export const CARD_SECONDS = 3

/** One stretch of the story: the intro card, a slide, or the outro card. */
type SegmentKind = { kind: 'intro' } | { kind: 'outro' } | { kind: 'slide'; index: number }
export type Segment = SegmentKind & { start: number; end: number; position: number }
export type SlideSpan = Extract<Segment, { kind: 'slide' }>

export function slideDuration(slide: Project['slides'][number]): number {
  return slideModule(slide).duration?.(slide) ?? slide.duration
}

export function segments(project: Project): Segment[] {
  const parts: (SegmentKind & { duration: number })[] = [
    ...(project.intro.enabled ? [{ kind: 'intro' as const, duration: CARD_SECONDS }] : []),
    ...project.slides.map((s, index) => ({ kind: 'slide' as const, index, duration: slideDuration(s) })),
    ...(project.outro.enabled ? [{ kind: 'outro' as const, duration: CARD_SECONDS }] : []),
  ]
  let t = 0
  return parts.map(({ duration, ...part }, position) => {
    const seg = { ...part, position, start: t, end: t + duration }
    t += duration
    return seg
  })
}

/** The span of each slide, by slide index (intro and outro left out). */
export function slideSpans(project: Project): SlideSpan[] {
  return segments(project).filter((s): s is SlideSpan => s.kind === 'slide')
}

export function storyDuration(project: Project): number {
  return segments(project).at(-1)?.end ?? 0
}

/** The segment shown at time t, and the time inside it. t is clamped to the story. */
export function locate(project: Project, t: number): { segment: Segment; local: number } | null {
  const all = segments(project)
  const last = all.at(-1)
  if (!last) return null
  const tc = Math.max(0, Math.min(t, last.end))
  const segment = all.find((s) => tc < s.end) ?? last
  return { segment, local: Math.min(tc, segment.end) - segment.start }
}
