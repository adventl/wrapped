import { describe, expect, it } from 'vitest'
import { sampleProject } from '../model/sample'
import { CARD_SECONDS, locate, slideSpans, storyDuration } from './timeline'

describe('timeline', () => {
  const sample = sampleProject()
  // Three 4 s Metric slides, no intro or outro.
  const bare = {
    ...sample,
    intro: { ...sample.intro, enabled: false },
    slides: sample.slides.slice(0, 3),
    outro: { ...sample.outro, enabled: false },
  }

  it('sums slide durations', () => {
    expect(storyDuration(bare)).toBe(12)
  })

  it('finds the slide and local time', () => {
    expect(locate(bare, 0)).toMatchObject({ segment: { kind: 'slide', index: 0 }, local: 0 })
    expect(locate(bare, 5)).toMatchObject({ segment: { kind: 'slide', index: 1 }, local: 1 })
    expect(locate(bare, 12)).toMatchObject({ segment: { kind: 'slide', index: 2 }, local: 4 })
    expect(locate(bare, 99)).toMatchObject({ segment: { kind: 'slide', index: 2 }, local: 4 })
  })

  it('adds the intro before and the outro after the slides', () => {
    const project = { ...sample, slides: bare.slides }
    expect(storyDuration(project)).toBe(12 + 2 * CARD_SECONDS)
    expect(locate(project, 1)).toMatchObject({ segment: { kind: 'intro' }, local: 1 })
    expect(slideSpans(project)[0]).toMatchObject({ index: 0, start: CARD_SECONDS, position: 1 })
    expect(locate(project, 16)).toMatchObject({ segment: { kind: 'outro' }, local: 1 })
  })
})
