import { describe, expect, it } from 'vitest'
import { textElement } from '../model/templates'
import { animatedElement, autoKeyframe, changeKeyframesAt, deleteKeyframesAt, keyframeTimes, setKeyframe, snap } from './keyframes'

const moving = textElement({
  keyframes: {
    position: [
      { t: 3, value: { x: 1, y: 0 }, ease: 'linear' },
      { t: 1, value: { x: 0, y: 0 }, ease: 'linear' },
    ],
    opacity: [
      { t: 0, value: { opacity: 0 }, ease: 'out' },
      { t: 2, value: { opacity: 1 }, ease: 'linear' },
    ],
  },
})

describe('keyframes', () => {
  it('holds the first value before, interpolates between and holds the last after', () => {
    expect(animatedElement(moving, 0).x).toBeCloseTo(0)
    expect(animatedElement(moving, 2).x).toBeCloseTo(0.5)
    expect(animatedElement(moving, 5).x).toBeCloseTo(1)
  })

  it('eases each segment by its first keyframe', () => {
    expect(animatedElement(moving, 1).opacity).toBeGreaterThan(0.5)
    expect(animatedElement(moving, 3).opacity).toBeCloseTo(1)
  })

  it('leaves settings without keyframes alone', () => {
    expect(animatedElement(moving, 2).size).toBe(moving.size)
  })

  it('adds a keyframe with the values at t, or updates the one there', () => {
    expect(setKeyframe(moving, 'position', 2).position).toHaveLength(3)
    const updated = setKeyframe(moving, 'position', 3, { ...moving, x: 9, y: 0 })
    expect(updated.position).toHaveLength(2)
    expect(updated.position?.[0].value).toEqual({ x: 9, y: 0 })
  })

  it('auto-keyframes only settings that already have keyframes', () => {
    const el = autoKeyframe(moving, { x: 0.2, y: 0.3, size: 10 }, 2)
    expect(el.keyframes.position).toHaveLength(3)
    expect(el.keyframes.size).toBeUndefined()
    expect(animatedElement(el, 2)).toMatchObject({ x: 0.2, y: 0.3, size: 10 })
  })

  it('keeps keyframes the change itself sets', () => {
    expect(autoKeyframe(moving, { keyframes: {} }, 2).keyframes).toEqual({})
  })

  it('lists the keyframe times once each, earliest first', () => {
    expect(keyframeTimes([moving])).toEqual([0, 1, 2, 3])
  })

  it('moves or deletes the keyframes at a time, of one setting or all', () => {
    expect(changeKeyframesAt(moving, 2, { t: 2.5 }, 'opacity').opacity?.[1].t).toBe(2.5)
    expect(changeKeyframesAt(moving, 1, { t: 1.5 }, 'opacity').position?.[1].t).toBe(1)
    const left = deleteKeyframesAt({ ...moving, keyframes: changeKeyframesAt(moving, 3, { t: 2 }) }, 2)
    expect(left.position).toHaveLength(1)
    expect(left.opacity).toHaveLength(1)
  })

  it('snaps to the nearest time within reach, else keeps t', () => {
    expect(snap(1.04, [0, 1, 2], 0.05)).toBe(1)
    expect(snap(1.96, [0, 1, 2], 0.05)).toBe(2)
    expect(snap(1.5, [0, 1, 2], 0.05)).toBe(1.5)
    expect(snap(5, [], 1)).toBe(5)
  })
})
