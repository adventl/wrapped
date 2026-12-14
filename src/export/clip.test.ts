import { describe, expect, it } from 'vitest'
import { sampleProject } from '../model/sample'
import { slideSpans, storyDuration } from '../render/timeline'
import { themes } from '../themes'
import { FPS, frameTimes, slideClip, storyClip } from './clip'

describe('export clips', () => {
  const project = sampleProject()
  const theme = themes[0]

  it('renders the whole story at 60 fps, ending one frame before the end', () => {
    const total = storyDuration(project)
    expect(FPS).toBe(60)
    const times = frameTimes(storyClip(project, theme), FPS)
    expect(times).toHaveLength(total * FPS)
    expect(times[0]).toBe(0)
    expect(times.at(-1)).toBeCloseTo(total - 1 / FPS)
  })

  it('exports one slide on its own, without the cross-fade', () => {
    const span = slideSpans(project)[1]
    const clip = slideClip(project, theme, 1)
    expect(clip.render.isolated).toBe(true)
    const times = frameTimes(clip, FPS)
    expect(times).toHaveLength((span.end - span.start) * FPS)
    expect(times[0]).toBe(span.start)
  })
})
