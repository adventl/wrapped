import { describe, expect, it, vi } from 'vitest'
import { sampleProject } from '../model/sample'
import type { Ctx } from './context'
import { drawElements } from './elements'
import { renderFrame } from './renderFrame'
import { slideSpans } from './timeline'

// Only which slides get drawn matters here, not the pixels.
vi.mock('./background', () => ({ drawBackground: vi.fn() }))
vi.mock('./elements', () => ({ drawElements: vi.fn() }))

/** Just the context calls renderFrame makes itself. */
function stubContext(): Ctx {
  const noop = () => {}
  return { canvas: { width: 1080, height: 1920 }, globalAlpha: 1, clearRect: noop, save: noop, restore: noop } as unknown as Ctx
}

describe('renderFrame at the start of a slide', () => {
  const project = sampleProject()
  const start = slideSpans(project)[1].start

  /** Ids and local times of the slides drawn for one frame. */
  function drawn(isolated: boolean): [string, number][] {
    const draw = vi.mocked(drawElements)
    draw.mockClear()
    renderFrame(stubContext(), project, start, { isolated })
    return draw.mock.calls.map(([, slide, t]): [string, number] => [slide.id, t])
  }

  it('draws the previous slide under the transition', () => {
    expect(drawn(false).map(([id]) => id)).toEqual([project.slides[0].id, project.slides[1].id])
  })

  it('draws only the slide itself, at its first frame, when isolated', () => {
    expect(drawn(true)).toEqual([[project.slides[1].id, 0]])
  })
})
