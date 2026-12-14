import { describe, expect, it } from 'vitest'
import { newRankingItem, rankingDuration, rankingSlide, revealAt } from './ranking'

function slide(items: number, fields = {}) {
  return {
    ...rankingSlide.create('r'),
    items: Array.from({ length: items }, () => ({ ...newRankingItem(), label: 'x', value: 1 })),
    ...fields,
  }
}

describe('ranking slide', () => {
  it('stretches to reveal every item plus a hold, capped at 8 s', () => {
    expect(rankingDuration(slide(3))).toBe(4) // needs 3.3 s, so the 4 s default stands
    expect(rankingDuration(slide(7))).toBeCloseTo(4.9) // 0.6 + 7 x 0.4 + 1.5
    expect(rankingDuration(slide(10, { duration: 3 }))).toBeCloseTo(6.1)
    expect(rankingDuration(slide(10, { duration: 5 }))).toBeCloseTo(6.1)
  })

  it('reveals #1 first top-down, and last in a countdown', () => {
    const top = slide(5, { order: 'topDown' })
    const countdown = slide(5, { order: 'countdown' })
    expect(revealAt(top, 0)).toBeLessThan(revealAt(top, 4))
    expect(revealAt(countdown, 0)).toBeGreaterThan(revealAt(countdown, 4))
  })

  it('asks for values in a bar chart and images in a grid', () => {
    const s = slide(3)
    expect(rankingSlide.missingFields({ ...s, title: 'Top' })).toEqual([])
    expect(rankingSlide.missingFields({ ...s, title: 'Top', layout: 'grid' })).toContain('Images (needed for an image grid)')
    const noValues = { ...s, title: 'Top', layout: 'bars' as const, items: s.items.map((i) => ({ ...i, value: null })) }
    expect(rankingSlide.missingFields(noValues)).toContain('Values (needed for a bar chart)')
  })

  it('lists the images it uses', () => {
    const s = slide(3)
    s.items[1].imageId = 'img-1'
    expect(rankingSlide.assets(s)).toEqual(['img-1'])
  })
})
