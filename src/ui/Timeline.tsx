import { useShallow } from 'zustand/react/shallow'
import { slideTypes } from '../slides/registry'
import { useStory } from '../store'
import { MusicPanel } from './MusicPanel'
import { SlideStrip } from './SlideStrip'
import { StoryCards } from './StoryCards'

/** The first column: every slide in story order, the actions that change that order, and story-wide settings. */
export function Timeline() {
  const s = useStory(
    useShallow((s) => ({
      slides: s.project.slides,
      selected: s.selected,
      select: s.select,
      addSlide: s.addSlide,
      duplicateSlide: s.duplicateSlide,
      deleteSlide: s.deleteSlide,
      moveSlide: s.moveSlide,
    })),
  )
  const n = s.selected + 1

  return (
    <section className="panel timeline" aria-labelledby="timeline-heading">
      <h2 id="timeline-heading">Timeline</h2>
      <SlideStrip slides={s.slides} selected={s.selected} onSelect={s.select} onMove={s.moveSlide} />
      <div className="toolbar" role="toolbar" aria-label={`Slide ${n}`}>
        <button
          onClick={() => s.moveSlide(s.selected, s.selected - 1)}
          disabled={s.selected === 0}
          title={`Move slide ${n} one place earlier`}
          aria-label={`Move slide ${n} one place earlier`}
        >
          ▲ Move
        </button>
        <button
          onClick={() => s.moveSlide(s.selected, s.selected + 1)}
          disabled={s.selected === s.slides.length - 1}
          title={`Move slide ${n} one place later`}
          aria-label={`Move slide ${n} one place later`}
        >
          ▼ Move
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
      <h3>Story</h3>
      <StoryCards />
      <MusicPanel />
    </section>
  )
}
