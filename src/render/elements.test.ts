import { describe, expect, it } from 'vitest'
import { iconElement, imageElement, textElement } from '../model/templates'
import type { Element } from '../model/schema'
import { makeContext, type Ctx, type Hit } from './context'
import { drawElements } from './elements'

/** A context whose text is 10 px wide per character. */
function stubContext(): Ctx {
  const noop = () => {}
  return {
    globalAlpha: 1,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    fillText: noop,
    stroke: noop,
    beginPath: noop,
    roundRect: noop,
    clip: noop,
    fillRect: noop,
    measureText: (s: string) => ({ width: s.length * 10 }),
  } as unknown as Ctx
}

function hitOfElement(el: Element): Hit {
  const hits: Hit[] = []
  // 9:16 safe area: x 90 → 990 (900 wide), y 250 → 1580 (1330 high).
  const rc = makeContext('9:16', {}, hits)
  drawElements(stubContext(), { id: 's', duration: 4, background: { colors: ['#000'], angle: 0 }, elements: [el] }, 1, rc)
  return hits[0]
}

const hitOf = (fields: Parameters<typeof textElement>[0]) => hitOfElement(textElement(fields))

describe('drawing a Text element', () => {
  it('places its anchor as a fraction of the safe area', () => {
    const size = 100
    const hit = hitOf({ text: 'Hello', x: 0.5, y: 0.5, size, align: 'center' })
    expect(hit).toMatchObject({ x: 540 - 25, w: 50, h: size * 1.15, anchor: { x: 0.5, y: 0.5 } })
    expect(hit.y + hit.h / 2).toBeCloseTo(250 + 665)
  })

  it('aligns the box to the anchor', () => {
    expect(hitOf({ text: 'Hello', x: 0, align: 'left' }).x).toBe(90)
    expect(hitOf({ text: 'Hello', x: 1, align: 'right' }).x).toBe(990 - 50)
  })

  it('may sit off the card, but no more than one card away', () => {
    const hit = hitOf({ text: 'Hello', x: -5, align: 'left' })
    expect(hit.x).toBe(-1080)
    expect(hit.anchor.x).toBeCloseTo((-1080 - 90) / 900)
  })
})

describe('drawing Image and Icon elements', () => {
  it('centres an image box on its anchor; without an image it is square', () => {
    expect(hitOfElement(imageElement({ width: 0.5 }))).toMatchObject({ x: 540 - 225, w: 450, h: 450, y: 915 - 225 })
  })

  it('centres an icon box of its size on its anchor', () => {
    expect(hitOfElement(iconElement({ source: 'emoji', icon: '🔥', size: 100 }))).toMatchObject({ x: 490, y: 865, w: 100, h: 100 })
  })
})
