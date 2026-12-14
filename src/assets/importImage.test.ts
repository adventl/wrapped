import { describe, expect, it } from 'vitest'
import { fitWithin, MAX_IMAGE_SIDE } from './importImage'

describe('fitWithin', () => {
  it('downscales the long side to the maximum, keeping the aspect ratio', () => {
    expect(fitWithin(4032, 3024, MAX_IMAGE_SIDE)).toEqual({ width: 2160, height: 1620 })
    expect(fitWithin(3000, 6000, MAX_IMAGE_SIDE)).toEqual({ width: 1080, height: 2160 })
  })

  it('never upscales', () => {
    expect(fitWithin(800, 600, MAX_IMAGE_SIDE)).toEqual({ width: 800, height: 600 })
  })
})
