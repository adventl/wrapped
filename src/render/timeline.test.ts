import { describe, expect, it } from 'vitest'
import { sampleProject } from '../model/sample'
import { locate, slideSpans, storyDuration } from './timeline'

describe('timeline', () => {
  // Three 4 s slides.
  const project = { ...sampleProject(), slides: sampleProject().slides.slice(0, 3) }

  it('sums slide durations', () => {
    expect(storyDuration(project)).toBe(12)
    expect(slideSpans(project)[1]).toEqual({ index: 1, start: 4, end: 8 })
  })

  it('finds the slide and local time', () => {
    expect(locate(project, 0)).toMatchObject({ span: { index: 0 }, local: 0 })
    expect(locate(project, 5)).toMatchObject({ span: { index: 1 }, local: 1 })
    expect(locate(project, 12)).toMatchObject({ span: { index: 2 }, local: 4 })
    expect(locate(project, 99)).toMatchObject({ span: { index: 2 }, local: 4 })
  })
})
