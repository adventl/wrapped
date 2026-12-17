import { temporal } from 'zundo'
import { create } from 'zustand'
import { sampleProject } from './model/sample'
import { MAX_ELEMENTS, type Background, type Element, type Music, type Project, type SizeId, type Slide } from './model/schema'
import { NEW_ELEMENT, newId, TEMPLATES, type TemplateId } from './model/templates'
import { autoKeyframe } from './render/keyframes'
import { slideSpans } from './render/timeline'

interface StoryState {
  project: Project
  selected: number
  /** Id of the element whose settings are open, on the selected slide; null shows the element list. */
  selectedElement: string | null
  /** Preview playhead, in seconds from the start of the story. */
  t: number
  /** Selects a slide and moves the playhead to its start. */
  select: (index: number) => void
  selectElement: (id: string | null) => void
  seek: (t: number) => void
  setProject: (project: Project) => void
  setSize: (size: SizeId) => void
  setMusic: (music: Music | null) => void
  /** Updates a slide by id. A function patch is applied to the slide as it is now, for changes that finish later. */
  updateSlide: (id: string, patch: Partial<Slide> | ((slide: Slide) => Partial<Slide>)) => void
  /** Gives every slide this background. */
  setAllBackgrounds: (background: Background) => void
  addSlide: (template: TemplateId) => void
  duplicateSlide: (index: number) => void
  deleteSlide: (index: number) => void
  moveSlide: (from: number, to: number) => void
  /** Adds an element to the selected slide, on top, and opens its settings. */
  addElement: (type: Element['type']) => void
  /** Changes an element; a change to a setting that has keyframes adds or updates one at the playhead. */
  updateElement: (slideId: string, id: string, patch: Partial<Element>) => void
  deleteElement: (slideId: string, id: string) => void
  /** Moves an element up or down the list (later elements are drawn on top). */
  moveElement: (slideId: string, from: number, to: number) => void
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
  return { project, selected, selectedElement: null, t: slideStart(project, selected) }
}

/** Seconds into a slide at the playhead, within the slide. */
export function slideTime(s: Pick<StoryState, 'project' | 't'>, slideId: string): number {
  const index = s.project.slides.findIndex((slide) => slide.id === slideId)
  const span = slideSpans(s.project)[index]
  return span ? Math.min(Math.max(s.t - span.start, 0), span.end - span.start) : 0
}

/** The project with one slide's elements changed. */
function withElements(s: StoryState, slideId: string, change: (elements: Element[]) => Element[]): Partial<StoryState> {
  return {
    project: {
      ...s.project,
      slides: s.project.slides.map((slide) => (slide.id === slideId ? { ...slide, elements: change(slide.elements) } : slide)),
    },
  }
}

export const useStory = create<StoryState>()(
  temporal(
    (set) => ({
      project: sampleProject(),
      selected: 0,
      selectedElement: null,
      t: 0,
      select: (selected) => set((s) => ({ selected, selectedElement: null, t: slideStart(s.project, selected) })),
      selectElement: (selectedElement) => set({ selectedElement }),
      seek: (t) => set({ t }),
      setProject: (project) => ownStep(() => set({ project, selected: 0, selectedElement: null, t: 0 })),
      setSize: (size) => set((s) => ({ project: { ...s.project, size } })),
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
      setAllBackgrounds: (background) =>
        ownStep(() => set((s) => ({ project: { ...s.project, slides: s.project.slides.map((slide) => ({ ...slide, background })) } }))),
      addSlide: (template) =>
        ownStep(() =>
          set((s) => {
            const slides = [...s.project.slides]
            slides.splice(s.selected + 1, 0, TEMPLATES[template].create(s.project.size))
            return withSlides(s, slides, s.selected + 1)
          }),
        ),
      duplicateSlide: (index) =>
        ownStep(() =>
          set((s) => {
            const slides = [...s.project.slides]
            const copy = structuredClone(slides[index])
            slides.splice(index + 1, 0, { ...copy, id: newId(), elements: copy.elements.map((el) => ({ ...el, id: newId() })) })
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
      addElement: (type) =>
        ownStep(() =>
          set((s) => {
            const slide = s.project.slides[s.selected]
            if (slide.elements.length >= MAX_ELEMENTS) return s
            const el = NEW_ELEMENT[type]()
            return { ...withElements(s, slide.id, (els) => [...els, el]), selectedElement: el.id }
          }),
        ),
      updateElement: (slideId, id, patch) =>
        set((s) => withElements(s, slideId, (els) => els.map((el) => (el.id === id ? autoKeyframe(el, patch, slideTime(s, slideId)) : el)))),
      deleteElement: (slideId, id) =>
        ownStep(() =>
          set((s) => ({
            ...withElements(s, slideId, (els) => els.filter((el) => el.id !== id)),
            selectedElement: s.selectedElement === id ? null : s.selectedElement,
          })),
        ),
      moveElement: (slideId, from, to) =>
        ownStep(() =>
          set((s) =>
            withElements(s, slideId, (els) => {
              if (to < 0 || to >= els.length || from === to) return els
              const next = [...els]
              const [moved] = next.splice(from, 1)
              next.splice(to, 0, moved)
              return next
            }),
          ),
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
