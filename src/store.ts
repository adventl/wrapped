import { temporal } from 'zundo'
import { create } from 'zustand'
import { newId, sampleProject } from './model/sample'
import type { Intro, Music, Outro, Project, SizeId, Slide } from './model/schema'
import { slideSpans } from './render/timeline'
import { slideTypes } from './slides/registry'

interface StoryState {
  project: Project
  selected: number
  /** Preview playhead, in seconds from the start of the story. */
  t: number
  /** Selects a slide and moves the playhead to its start. */
  select: (index: number) => void
  seek: (t: number) => void
  setProject: (project: Project) => void
  setSize: (size: SizeId) => void
  setTheme: (themeId: string) => void
  setIntro: (patch: Partial<Intro>) => void
  setOutro: (patch: Partial<Outro>) => void
  setMusic: (music: Music | null) => void
  /** Updates a slide by id. A function patch is applied to the slide as it is now, for changes that finish later. */
  updateSlide: (id: string, patch: Partial<Slide> | ((slide: Slide) => Partial<Slide>)) => void
  addSlide: (type: Slide['type']) => void
  duplicateSlide: (index: number) => void
  deleteSlide: (index: number) => void
  moveSlide: (from: number, to: number) => void
}

/** Changes closer together than this are undone as one step, so typing a word is one undo. */
const UNDO_GROUP_MS = 600

let lastChange = 0

/**
 * Records the state before a burst of changes, and nothing more until the
 * changes pause for UNDO_GROUP_MS. Undo, redo and ownStep end a burst.
 */
function groupBursts<A extends unknown[]>(save: (...args: A) => void): (...args: A) => void {
  return (...args) => {
    const now = Date.now()
    if (now - lastChange > UNDO_GROUP_MS) save(...args)
    lastChange = now
  }
}

/** Records a change as an undo step of its own, never merged with the changes just before or after it. */
function ownStep(change: () => void): void {
  lastChange = 0
  change()
  lastChange = 0
}

/** Where a slide starts, so playing from there shows its transition in and its whole animation. */
function slideStart(project: Project, index: number): number {
  return slideSpans(project)[index].start
}

function withSlides(s: StoryState, slides: Slide[], selected: number): Partial<StoryState> {
  const project = { ...s.project, slides }
  return { project, selected, t: slideStart(project, selected) }
}

export const useStory = create<StoryState>()(
  temporal(
    (set) => ({
      project: sampleProject(),
      selected: 0,
      t: 0,
      select: (selected) => set((s) => ({ selected, t: slideStart(s.project, selected) })),
      seek: (t) => set({ t }),
      setProject: (project) => ownStep(() => set({ project, selected: 0, t: 0 })),
      setSize: (size) => set((s) => ({ project: { ...s.project, size } })),
      setTheme: (themeId) => set((s) => ({ project: { ...s.project, themeId } })),
      setIntro: (patch) => set((s) => ({ project: { ...s.project, intro: { ...s.project.intro, ...patch } } })),
      setOutro: (patch) => set((s) => ({ project: { ...s.project, outro: { ...s.project.outro, ...patch } } })),
      setMusic: (music) => set((s) => ({ project: { ...s.project, music } })),
      updateSlide: (id, patch) =>
        set((s) => ({
          project: {
            ...s.project,
            slides: s.project.slides.map((slide) =>
              slide.id === id ? ({ ...slide, ...(typeof patch === 'function' ? patch(slide) : patch) } as Slide) : slide,
            ),
          },
        })),
      addSlide: (type) =>
        ownStep(() =>
          set((s) => {
            const slides = [...s.project.slides]
            slides.splice(s.selected + 1, 0, slideTypes[type].create(newId()))
            return withSlides(s, slides, s.selected + 1)
          }),
        ),
      duplicateSlide: (index) =>
        ownStep(() =>
          set((s) => {
            const slides = [...s.project.slides]
            slides.splice(index + 1, 0, { ...structuredClone(slides[index]), id: newId() })
            return withSlides(s, slides, index + 1)
          }),
        ),
      deleteSlide: (index) =>
        ownStep(() =>
          set((s) => {
            if (s.project.slides.length <= 1) return {}
            const slides = s.project.slides.filter((_, i) => i !== index)
            return withSlides(s, slides, Math.min(index, slides.length - 1))
          }),
        ),
      moveSlide: (from, to) =>
        ownStep(() =>
          set((s) => {
            if (to < 0 || to >= s.project.slides.length || from === to) return {}
            const slides = [...s.project.slides]
            const [moved] = slides.splice(from, 1)
            slides.splice(to, 0, moved)
            return withSlides(s, slides, to)
          }),
        ),
    }),
    {
      // Only the project is undoable; selection and the playhead are not.
      partialize: (s) => ({ project: s.project }),
      equality: (a, b) => a.project === b.project,
      limit: 100,
      handleSet: (handleSet) => groupBursts(handleSet),
    },
  ),
)

/** Starts a fresh undo history, for example after restoring a saved project. */
export function resetHistory(): void {
  lastChange = 0
  useStory.temporal.getState().clear()
}

/** Undo or redo, keeping the same slide selected wherever it ends up. */
export function undo(): void {
  keepSelection(() => useStory.temporal.getState().undo())
}

export function redo(): void {
  keepSelection(() => useStory.temporal.getState().redo())
}

/**
 * Runs an undo or redo, then reselects the slide that was selected before, by
 * id. If that slide no longer exists, keeps the position, within the slides.
 */
function keepSelection(step: () => void): void {
  lastChange = 0
  const before = useStory.getState()
  const id = before.project.slides[before.selected]?.id
  step()
  const { project, select } = useStory.getState()
  const index = project.slides.findIndex((s) => s.id === id)
  select(index >= 0 ? index : Math.min(before.selected, project.slides.length - 1))
}
