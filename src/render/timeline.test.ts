import { describe, expect, it } from 'vitest'
import { sampleProject } from '../model/sample'
import { locate, storyDuration } from './timeline'

describe('timeline', () => {
  const project = sampleProject() // three 4 s slides

  it('sums slide durations', () => {
    expect(storyDuration(project)).toBe(12)
  })

  it('finds the slide and local time', () => {
    expect(locate(project, 0)).toEqual({ index: 0, local: 0 })
    expect(locate(project, 5)).toEqual({ index: 1, local: 1 })
    expect(locate(project, 12)).toEqual({ index: 2, local: 4 })
    expect(locate(project, 99)).toEqual({ index: 2, local: 4 })
  })

  it('returns null for an empty story', () => {
    expect(locate({ ...project, slides: [] }, 1)).toBeNull()
  })
})
