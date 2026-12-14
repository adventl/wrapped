import { describe, expect, it } from 'vitest'
import { sampleProject } from '../model/sample'
import { themes } from '../themes'
import { FPS, frameTimes, slideClip, storyClip } from './clip'

describe('export clips', () => {
  const project = sampleProject() // three 4 s slides
  const theme = themes[0]

  it('renders the whole story at 30 fps, ending one frame before the end', () => {
    const times = frameTimes(storyClip(project, theme), FPS)
    expect(times).toHaveLength(12 * FPS)
    expect(times[0]).toBe(0)
    expect(times.at(-1)).toBeCloseTo(12 - 1 / FPS)
  })

  it('exports one slide on its own, without the cross-fade', () => {
    const clip = slideClip(project, theme, 1)
    expect(clip.render.isolated).toBe(true)
    const times = frameTimes(clip, FPS)
    expect(times).toHaveLength(4 * FPS)
    expect(times[0]).toBe(4)
  })
})
