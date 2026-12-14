import { describe, expect, it } from 'vitest'
import { clampOffset, musicEnvelope } from './mix'

describe('music', () => {
  it('fades in over 1 s and out over 2 s at the chosen volume', () => {
    expect(musicEnvelope(20, 0.8)).toEqual([
      [0, 0],
      [1, 0.8],
      [18, 0.8],
      [20, 0],
    ])
  })

  it('shortens the fades for very short clips', () => {
    const env = musicEnvelope(3, 1)
    expect(env[1][0]).toBe(1)
    expect(env[2][0]).toBe(2)
  })

  it('keeps the start offset inside the track', () => {
    expect(clampOffset(10, 30)).toBe(10)
    expect(clampOffset(45, 30)).toBe(29.5)
    expect(clampOffset(-1, 30)).toBe(0)
  })
})
