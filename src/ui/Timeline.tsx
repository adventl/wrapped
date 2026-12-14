import { useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { Slide } from '../model/schema'
import { slideTypes } from '../slides/registry'
import { useStory } from '../store'
import { SlideStrip } from './SlideStrip'

/** The first column: every slide in story order, with a minibar to add, duplicate and delete. */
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
  const addMenu = useRef<HTMLDetailsElement>(null)
  const n = s.selected + 1

  const add = (type: Slide['type']) => {
    s.addSlide(type)
    if (addMenu.current) addMenu.current.open = false
  }

  return (
    <section className="panel timeline" aria-labelledby="timeline-heading">
      <h2 id="timeline-heading">Timeline</h2>
      <SlideStrip slides={s.slides} selected={s.selected} onSelect={s.select} onMove={s.moveSlide} />
      <div className="minibar" role="toolbar" aria-label="Slides">
        <details ref={addMenu} className="add-menu">
          <summary title="Add a slide after the selected one" aria-label="Add a slide after the selected one">
            <Icon d="M12 5v14M5 12h14" />
          </summary>
          <div className="menu">
            {Object.values(slideTypes).map((m) => (
              <button key={m.type} onClick={() => add(m.type)}>
                {m.label} slide
              </button>
            ))}
          </div>
        </details>
        <button onClick={() => s.duplicateSlide(s.selected)} title={`Duplicate slide ${n}`} aria-label={`Duplicate slide ${n}`}>
          <Icon d="M9 9h10v10H9zM5 15V5h10" />
        </button>
        <button
          onClick={() => s.deleteSlide(s.selected)}
          disabled={s.slides.length <= 1}
          title={`Delete slide ${n}`}
          aria-label={`Delete slide ${n}`}
        >
          <Icon d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
        </button>
      </div>
    </section>
  )
}

/** A 24 px line icon from one SVG path. */
function Icon({ d }: { d: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
