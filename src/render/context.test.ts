import { describe, expect, it, vi } from 'vitest'
import type { Ctx } from '../slides/types'
import { getTheme } from '../themes'
import { drawPlaced, makeContext, type Hit } from './context'

describe('drawPlaced', () => {
  const ctx = { save: vi.fn(), restore: vi.fn(), translate: vi.fn() } as unknown as Ctx
  // 9:16 safe area: x 90 → 990 (900 wide), y 250 → 1580 (1330 high).
  const box = { x: 100, y: 300, w: 200, h: 100 }

  function placed(offset: { x: number; y: number }): Hit {
    const hits: Hit[] = []
    const rc = makeContext('9:16', getTheme('bold-gradients'), 0, {}, { value: offset }, hits)
    drawPlaced(ctx, rc, 'value', box, () => {})
    return hits[0]
  }

  it('moves an element by its offset, as a fraction of the safe area', () => {
    expect(placed({ x: 0.1, y: 0.1 })).toMatchObject({ x: 190, y: 433, dx: 90, dy: 133 })
  })

  it('keeps the element inside the safe area', () => {
    expect(placed({ x: -1, y: 2 })).toMatchObject({ x: 90, y: 1480 })
  })
})
