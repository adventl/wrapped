import { useShallow } from 'zustand/react/shallow'
import { slideModule, slideTypes } from '../slides/registry'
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
  const slide = s.slides[s.selected]
  const n = s.selected + 1

  return (
    <section className="editor">
      <StoryCards />
      <MusicPanel />
      <SlideStrip slides={s.slides} selected={s.selected} onSelect={s.select} onMove={s.moveSlide} />
      <div className="toolbar" role="toolbar" aria-label={`Slide ${n}`}>
        {slide && (
          <strong className="slide-title">
            Slide {n} · {slideModule(slide).label}
          </strong>
        )}
        <button
          onClick={() => s.moveSlide(s.selected, s.selected - 1)}
          disabled={s.selected === 0}
          title={`Move slide ${n} one place earlier`}
          aria-label={`Move slide ${n} one place earlier`}
        >
          ◀ Move
        </button>
        <button
          onClick={() => s.moveSlide(s.selected, s.selected + 1)}
          disabled={s.selected === s.slides.length - 1}
          title={`Move slide ${n} one place later`}
          aria-label={`Move slide ${n} one place later`}
        >
          Move ▶
        </button>
        <button onClick={() => s.duplicateSlide(s.selected)}>Duplicate</button>
        <button onClick={() => s.deleteSlide(s.selected)} disabled={s.slides.length <= 1}>
          Delete
        </button>
      </div>
      <div className="toolbar" role="toolbar" aria-label="Add a slide after the selected one">
        {Object.values(slideTypes).map((m) => (
          <button key={m.type} onClick={() => s.addSlide(m.type)}>
            + {m.label} slide
          </button>
        ))}
      </div>
      {slide && <SlideForm key={slide.id} slide={slide} onChange={(patch) => s.updateSlide(s.selected, patch)} />}
    </section>
  )
}
