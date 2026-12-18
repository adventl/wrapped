import { describe, expect, it } from 'vitest'
import { chartElement, gradient, iconElement, imageElement, textElement } from '../model/templates'
import type { Element } from '../model/schema'
import { makeContext, type Ctx, type Hit } from './context'
import { drawElements, highlightedCell } from './elements'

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
    const hit = hitOf({ text: 'Hello', x: 0.5, y: 0.5, size })
    expect(hit).toMatchObject({ x: 540 - 25, w: 50, h: size * 1.15, anchor: { x: 0.5, y: 0.5 } })
    expect(hit.y + hit.h / 2).toBeCloseTo(250 + 665)
  })

  it('fits its box to its widest line, keeps the alignment\'s edge on the anchor and aligns the lines', () => {
    const lineX = (align: 'left' | 'center' | 'right') => {
      const xs: number[] = []
      const ctx = { ...stubContext(), fillText: (_: string, x: number) => xs.push(x) } as unknown as Ctx
      const rc = makeContext('9:16', {}, [])
      const el = textElement({ text: 'Hello\nHi', align })
      drawElements(ctx, { id: 's', duration: 4, background: gradient(['#000'], 0), elements: [el] }, 1, rc)
      return xs[1]
    }
    // The box is 50 px wide ("Hello"); "Hi" is 20 px. The alignment's edge sits on the anchor, 540.
    expect(lineX('left')).toBe(540)
    expect(lineX('center')).toBe(540 - 10)
    expect(lineX('right')).toBe(540 - 20)
  })

  it('wraps long text at the safe area', () => {
    // 900 px safe area = 90 characters, so two 50-character words go on two lines.
    const word = 'x'.repeat(50)
    expect(hitOf({ text: `${word} ${word}`, size: 100 })).toMatchObject({ w: 500, h: 2 * 100 * 1.15 })
  })

  it('may sit off the card, but no more than one card away', () => {
    const hit = hitOf({ text: 'Hello', x: -5 })
    expect(hit.x).toBe(-1080 - 25)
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

  it('lays a photo grid out in rows of cells of its shape', () => {
    const hit = hitOfElement(imageElement({ layout: 'grid', shape: 'square', width: 1, columns: 2, gap: 100, assetIds: ['a', 'b', 'c'] }))
    // Cells are (900 - 100) / 2 = 400 px; three photos take two rows.
    expect(hit).toMatchObject({ w: 900, h: 400 * 2 + 100 })
    expect(hitOfElement(imageElement({ layout: 'grid', shape: 'rectangle', width: 1, columns: 2, gap: 100, assetIds: ['a', 'b', 'c'] })).h).toBe(500 * 2 + 100)
  })

  it('crops a single image to a square or rectangle shape', () => {
    expect(hitOfElement(imageElement({ shape: 'square', width: 0.5 }))).toMatchObject({ w: 450, h: 450 })
    expect(hitOfElement(imageElement({ shape: 'rectangle', width: 0.5 }))).toMatchObject({ w: 450, h: 450 * 1.25 })
  })

  it('grows a carousel ring with its photos and gap, up to a limit, unless it holds one photo', () => {
    expect(hitOfElement(imageElement({ layout: 'carousel', width: 0.5, assetIds: ['a'] }))).toMatchObject({ w: 450, h: 450 * 1.25 })
    const width = (count: number, gap = 0) =>
      hitOfElement(imageElement({ layout: 'carousel', width: 0.3, gap, assetIds: Array.from({ length: count }, (_, i) => `p${i}`) })).w
    expect(width(3)).toBeLessThan(width(4))
    expect(width(4)).toBeLessThan(width(4, 50))
    expect(width(4, 50)).toBeLessThan(width(40))
    expect(width(40)).toBe(width(50))
  })

  it('makes a slide box of the middle photo and its two neighbours', () => {
    expect(hitOfElement(imageElement({ layout: 'slide', width: 0.5, gap: 50, assetIds: ['a', 'b'] }))).toMatchObject({ w: 450 + 2 * 500, h: 450 * 1.25 })
  })
})

describe('grid highlight', () => {
  it('lands on the stop-on photo and stays there', () => {
    expect(highlightedCell(9, 4, 3, 3, 'el')).toEqual({ cell: 4, prev: expect.any(Number), k: 1 })
    expect(highlightedCell(9, 4, 10, 3, 'el').cell).toBe(4)
  })

  it('moves to another nearby cell on every glide at full speed, the same way every time', () => {
    // Full speed (a glide every 0.5 s) is reached after 1 s. 25 cells in 5 columns: the next is at most 2 across or down.
    const at = (j: number) => highlightedCell(25, -1, 1.01 + j * 0.5, 3, 'el', 1, 5).cell
    const cells = Array.from({ length: 30 }, (_, j) => at(j))
    cells.slice(1).forEach((cell, j) => {
      expect(cell).not.toBe(cells[j])
      expect(Math.abs((cell % 5) - (cells[j] % 5))).toBeLessThanOrEqual(2)
      expect(Math.abs(Math.floor(cell / 5) - Math.floor(cells[j] / 5))).toBeLessThanOrEqual(2)
    })
    expect(Array.from({ length: 30 }, (_, j) => at(j))).toEqual(cells)
  })

  it('stays still at speed 0 and lands at once at top speed', () => {
    expect(highlightedCell(9, 4, 3, 3, 'el', 0).cell).not.toBe(4)
    expect(highlightedCell(9, 4, 0, 3, 'el', 4).cell).toBe(4)
  })

  it('jumps twice as often at speed 2', () => {
    const count = (speed: number) => new Set(Array.from({ length: 40 }, (_, j) => highlightedCell(9, -1, 1 + j * 0.05, 3, 'el', speed).prev + ':' + highlightedCell(9, -1, 1 + j * 0.05, 3, 'el', speed).cell)).size
    expect(count(2)).toBeGreaterThan(count(1))
  })

  it('glides steadily from one cell to the next', () => {
    // At full speed (from 1 s in) glide m starts at 0.5 + 0.5m s and lasts 0.5 s.
    expect(highlightedCell(9, -1, 0.51 + 0.5 * 5, 3, 'el').k).toBeLessThan(0.05)
    expect(highlightedCell(9, -1, 0.5 + 0.5 * 5 + 0.25, 3, 'el').k).toBeCloseTo(0.5)
  })

  it('jumps slowly at first and last, fastest in between', () => {
    const cells = Array.from({ length: 101 }, (_, j) => highlightedCell(9, 4, (j / 100) * 10, 10, 'el').cell)
    const changes = (from: number, to: number) => cells.slice(from, to).filter((c, j) => c !== cells[from + j - 1] && from + j > 0).length
    expect(changes(1, 21)).toBeLessThan(changes(40, 60))
    expect(changes(81, 101)).toBeLessThan(changes(40, 60))
  })
})
