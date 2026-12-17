import { describe, expect, it } from 'vitest'
import { chartElement, gradient, iconElement, imageElement, textElement } from '../model/templates'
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
    fill: noop,
    rect: noop,
    arc: noop,
    lineTo: noop,
    measureText: (s: string) => ({ width: s.length * 10 }),
  } as unknown as Ctx
}

function hitOfElement(el: Element): Hit {
  const hits: Hit[] = []
  // 9:16 safe area: x 90 → 990 (900 wide), y 250 → 1580 (1330 high).
  const rc = makeContext('9:16', {}, hits)
  drawElements(stubContext(), { id: 's', duration: 4, background: gradient(['#000'], 0), elements: [el] }, 1, rc)
  return hits[0]
}

const hitOf = (fields: Parameters<typeof textElement>[0]) => hitOfElement(textElement(fields))

describe('drawing a Text element', () => {
  it('places its anchor as a fraction of the safe area', () => {
    const size = 100
    const hit = hitOf({ text: 'Hello', x: 0.5, y: 0.5, size, width: 0.5 })
    expect(hit).toMatchObject({ x: 540 - 225, w: 450, h: size * 1.15, anchor: { x: 0.5, y: 0.5 } })
    expect(hit.y + hit.h / 2).toBeCloseTo(250 + 665)
  })

  it('aligns its lines inside its box, which stays put', () => {
    const lineX = (align: 'left' | 'center' | 'right') => {
      const xs: number[] = []
      const ctx = { ...stubContext(), fillText: (_: string, x: number) => xs.push(x) } as unknown as Ctx
      const rc = makeContext('9:16', {}, [])
      const el = textElement({ text: 'Hello', width: 0.5, align })
      drawElements(ctx, { id: 's', duration: 4, background: gradient(['#000'], 0), elements: [el] }, 1, rc)
      return xs[0]
    }
    // The box is 450 px wide, centred on 540.
    expect(lineX('left')).toBe(315)
    expect(lineX('center')).toBe(540 - 25)
    expect(lineX('right')).toBe(765 - 50)
  })

  it('may sit off the card, but no more than one card away', () => {
    const hit = hitOf({ text: 'Hello', x: -5, width: 0.5 })
    expect(hit.x).toBe(-1080 - 225)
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

describe('drawing the other element types', () => {
  // 9:16 safe area is 900 px wide.
  it('sizes a progress bar by its width and thickness', () => {
    expect(hitOfElement(chartElement({ style: 'progress', width: 0.5, height: 40 }))).toMatchObject({ w: 450, h: 40 })
  })

  it('adds a line of values above a chart and a line of labels below it', () => {
    expect(hitOfElement(chartElement({ width: 0.5, height: 300 }))).toMatchObject({ w: 450, h: 300 + 2 * 40 * 1.15 })
  })

  it('lays a photo grid out in rows of square cells', () => {
    const hit = hitOfElement(imageElement({ layout: 'grid', width: 1, columns: 2, gap: 100, assetIds: ['a', 'b', 'c'] }))
    // Cells are (900 - 100) / 2 = 400 px; three photos take two rows.
    expect(hit).toMatchObject({ w: 900, h: 400 * 2 + 100 })
  })

  it('widens a carousel by its ring, unless it holds one photo', () => {
    expect(hitOfElement(imageElement({ layout: 'carousel', width: 0.5, assetIds: ['a'] }))).toMatchObject({ w: 450, h: 450 * 1.25 })
    expect(hitOfElement(imageElement({ layout: 'carousel', width: 0.5, assetIds: ['a', 'b'] })).w).toBeCloseTo(450 * 2.6)
  })
})
