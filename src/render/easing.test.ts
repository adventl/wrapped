import { describe, expect, it } from 'vitest'
import { countEase } from './easing'

describe('countEase', () => {
  it('is fast at the start and slows down toward the target', () => {
    expect(countEase(0)).toBe(0)
    expect(countEase(0.3)).toBeGreaterThan(0.7)
    // The last tenth of the time covers only a sliver of the range.
    expect(countEase(1) - countEase(0.9)).toBeLessThan(0.01)
  })

  it('lands exactly on the target', () => {
    expect(countEase(1)).toBe(1)
  })
})
