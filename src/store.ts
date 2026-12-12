import { create } from 'zustand'
import { sampleProject } from './model/sample'
import type { Project, SizeId, Slide } from './model/schema'
import { slideSpans } from './render/timeline'

interface StoryState {
  project: Project
  selected: number
  /** Preview playhead, in seconds from the start of the story. */
  t: number
  /** Selects a slide and moves the playhead to its start. */
  select: (index: number) => void
  seek: (t: number) => void
  setSize: (size: SizeId) => void
  setTheme: (themeId: string) => void
  updateSlide: (index: number, patch: Partial<Slide>) => void
}

export const useStory = create<StoryState>()((set) => ({
  project: sampleProject(),
  selected: 0,
  t: 0,
  select: (selected) => set((s) => ({ selected, t: slideSpans(s.project)[selected].start })),
  seek: (t) => set({ t }),
  setSize: (size) => set((s) => ({ project: { ...s.project, size } })),
  setTheme: (themeId) => set((s) => ({ project: { ...s.project, themeId } })),
  updateSlide: (index, patch) =>
    set((s) => ({
      project: {
        ...s.project,
        slides: s.project.slides.map((slide, i) => (i === index ? ({ ...slide, ...patch } as Slide) : slide)),
      },
    })),
}))
