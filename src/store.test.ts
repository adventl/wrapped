import { beforeEach, describe, expect, it } from 'vitest'
import { sampleProject } from './model/sample'
import { locate } from './render/timeline'
import { redo, resetHistory, undo, useStory } from './store'

const ids = () => useStory.getState().project.slides.map((s) => s.id)

describe('story store', () => {
  beforeEach(() => {
    // Three Metric slides.
    useStory.getState().setProject({ ...sampleProject(), slides: sampleProject().slides.slice(0, 3) })
    resetHistory()
  })

  it('adds, duplicates, moves and deletes slides, keeping the selection on the changed slide', () => {
    const { addSlide, duplicateSlide, moveSlide, deleteSlide } = useStory.getState()
    addSlide('metric')
    expect(ids()).toHaveLength(4)
    expect(useStory.getState().selected).toBe(1)

    duplicateSlide(0)
    expect(ids()[1]).not.toBe(ids()[0])
    expect(useStory.getState().project.slides[1]).toMatchObject({ metricName: 'Total views' })

    const before = ids()
    moveSlide(0, 2)
    expect(ids()).toEqual([before[1], before[2], before[0], before[3], before[4]])
    expect(useStory.getState().selected).toBe(2)

    deleteSlide(2)
    expect(ids()).not.toContain(before[0])
  })

  it('never deletes the last slide', () => {
    const { deleteSlide } = useStory.getState()
    for (let i = 0; i < 5; i++) deleteSlide(0)
    expect(ids()).toHaveLength(1)
  })

  it('undoes and redoes project changes', async () => {
    const original = ids()
    useStory.getState().deleteSlide(2)
    // Changes in a quick burst are one undo step; wait for the burst to end.
    await new Promise((r) => setTimeout(r, 700))
    useStory.getState().deleteSlide(0)
    expect(ids()).toHaveLength(1)

    undo()
    expect(ids()).toHaveLength(2)
    undo()
    expect(ids()).toEqual(original)
    redo()
    expect(ids()).toHaveLength(2)
  })

  it('keeps the same slide selected when undo moves it back', async () => {
    const moved = ids()[1]
    useStory.getState().select(1)
    useStory.getState().moveSlide(1, 2)
    expect(useStory.getState().selected).toBe(2)
    undo()
    expect(ids()[1]).toBe(moved)
    expect(useStory.getState().selected).toBe(1)
    redo()
    expect(useStory.getState().selected).toBe(2)
  })

  it('selects a nearby slide when undo removes the selected one', () => {
    useStory.getState().select(2)
    useStory.getState().addSlide('metric') // added after slide 3, at index 3, and selected
    expect(useStory.getState().selected).toBe(3)
    undo()
    expect(ids()).toHaveLength(3)
    expect(useStory.getState().selected).toBe(2)
  })

  it('shows the selected slide fully revealed, not the previous slide', () => {
    useStory.getState().select(2)
    const { project, t } = useStory.getState()
    // At a slide's first frame the transition hasn't started, so the previous slide would show.
    expect(locate(project, t)).toMatchObject({ segment: { kind: 'slide', index: 2 } })
    expect(locate(project, t)!.local).toBeGreaterThan(3.9)
  })

  it('does not record selection or playhead changes', () => {
    useStory.getState().select(2)
    useStory.getState().seek(5)
    expect(useStory.temporal.getState().pastStates).toHaveLength(0)
  })
})
