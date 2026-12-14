import { useShallow } from 'zustand/react/shallow'
import { slideModule } from '../slides/registry'
import { useStory } from '../store'
import { SlideForm } from './forms'
import { MusicPanel } from './MusicPanel'
import { StoryCards } from './StoryCards'

/** The third column: the fields of the selected slide, then the story-wide intro, outro and music. */
export function Configuration() {
  const s = useStory(
    useShallow((s) => ({
      slides: s.project.slides,
      selected: s.selected,
      updateSlide: s.updateSlide,
    })),
  )
  const slide = s.slides[s.selected]

  return (
    <section className="panel configuration" aria-labelledby="configuration-heading">
      <h2 id="configuration-heading">Configuration</h2>
      {slide && (
        <>
          <strong>
            Slide {s.selected + 1} · {slideModule(slide).label}
          </strong>
          <SlideForm key={slide.id} slide={slide} onChange={(patch) => s.updateSlide(s.selected, patch)} />
        </>
      )}
      <h3>Story</h3>
      <StoryCards />
      <MusicPanel />
    </section>
  )
}
