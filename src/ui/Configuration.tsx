import { Card, ScrollArea, Stack, Text, Title } from '@mantine/core'
import { useShallow } from 'zustand/react/shallow'
import { slideModule } from '../slides/registry'
import { useStory } from '../store'
import { SlideForm } from './forms'
import { MusicPanel } from './MusicPanel'
import { PanelTitle } from './PanelTitle'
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
    <Card component="section" withBorder radius="md" className="panel configuration" aria-labelledby="configuration-heading">
      <ScrollArea className="panel-scroll" offsetScrollbars="present">
        <Stack>
          <PanelTitle id="configuration-heading">Configuration</PanelTitle>
          {slide && (
            <>
              <Text fw={700}>
                Slide {s.selected + 1} · {slideModule(slide).label}
              </Text>
              <SlideForm key={slide.id} slide={slide} onChange={(patch) => s.updateSlide(s.selected, patch)} />
            </>
          )}
          <Title order={3} fz="sm" c="dimmed">
            Story
          </Title>
          <StoryCards />
          <MusicPanel />
        </Stack>
      </ScrollArea>
    </Card>
  )
}
