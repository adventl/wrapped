import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { Slide } from '../model/schema'
import { slideTypes } from '../slides/registry'
import { useStory } from '../store'
import { SlideForm } from './forms'
import { SlideStrip } from './SlideStrip'
import { MusicPanel } from './MusicPanel'
import { StoryCards } from './StoryCards'

export function Editor() {
  const s = useStory(
    useShallow((s) => ({
      slides: s.project.slides,
      selected: s.selected,
      select: s.select,
      updateSlide: s.updateSlide,
      addSlide: s.addSlide,
      duplicateSlide: s.duplicateSlide,
      deleteSlide: s.deleteSlide,
      moveSlide: s.moveSlide,
    })),
  )
  const [newType, setNewType] = useState<Slide['type']>('metric')
  const slide = s.slides[s.selected]
  const n = s.selected + 1

  return (
    <section className="editor">
      <StoryCards />
      <MusicPanel />
      <SlideStrip slides={s.slides} selected={s.selected} onSelect={s.select} onMove={s.moveSlide} />
      <div className="toolbar" role="toolbar" aria-label={`Slide ${n}`}>
        <button onClick={() => s.moveSlide(s.selected, s.selected - 1)} disabled={s.selected === 0} aria-label={`Move slide ${n} earlier`}>
          ◀
        </button>
        <button
          onClick={() => s.moveSlide(s.selected, s.selected + 1)}
          disabled={s.selected === s.slides.length - 1}
          aria-label={`Move slide ${n} later`}
        >
          ▶
        </button>
        <button onClick={() => s.duplicateSlide(s.selected)}>Duplicate</button>
        <button onClick={() => s.deleteSlide(s.selected)} disabled={s.slides.length <= 1}>
          Delete
        </button>
        <span className="spacer" />
        <select value={newType} onChange={(e) => setNewType(e.target.value as Slide['type'])} aria-label="New slide type">
          {Object.values(slideTypes).map((m) => (
            <option key={m.type} value={m.type}>
              {m.label}
            </option>
          ))}
        </select>
        <button onClick={() => s.addSlide(newType)}>Add slide</button>
      </div>
      {slide && <SlideForm key={slide.id} slide={slide} onChange={(patch) => s.updateSlide(s.selected, patch)} />}
    </section>
  )
}
