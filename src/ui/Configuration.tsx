import { Button, Card, Input, ScrollArea, Slider, Stack, Text, Title } from '@mantine/core'
import { IconArrowLeft } from '@tabler/icons-react'
import { useShallow } from 'zustand/react/shallow'
import { SLIDE_MAX_SECONDS, SLIDE_MIN_SECONDS } from '../model/schema'
import { useStory } from '../store'
import { BackgroundForm } from './BackgroundForm'
import { ElementList } from './ElementList'
import { MusicPanel } from './MusicPanel'
import { PanelTitle } from './PanelTitle'
import { ElementForm } from './ElementForm'

/**
 * The third column: the selected card's elements, or the settings of the element
 * picked from that list, then the story's music.
 */
export function Configuration() {
  const s = useStory(
    useShallow((s) => ({
      slide: s.project.slides[s.selected],
      selected: s.selected,
      selectedElement: s.selectedElement,
      selectElement: s.selectElement,
      updateSlide: s.updateSlide,
      updateElement: s.updateElement,
    })),
  )
  const element = s.slide?.elements.find((el) => el.id === s.selectedElement)

  return (
    <Card component="section" withBorder radius="md" className="panel configuration" aria-labelledby="configuration-heading">
      <ScrollArea className="panel-scroll" offsetScrollbars="present">
        <Stack>
          <PanelTitle id="configuration-heading">Configuration</PanelTitle>
          {s.slide && element && (
            <>
              <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} justify="start" onClick={() => s.selectElement(null)}>
                Card {s.selected + 1} elements
              </Button>
              <ElementForm key={element.id} element={element} onChange={(patch) => s.updateElement(s.slide.id, element.id, patch)} />
            </>
          )}
          {s.slide && !element && (
            <>
              <Text fw={700}>Card {s.selected + 1}</Text>
              <ElementList slide={s.slide} />
              <Input.Wrapper label={`Duration: ${s.slide.duration} s`}>
                <Slider
                  thumbLabel="Duration"
                  label={null}
                  min={SLIDE_MIN_SECONDS}
                  max={SLIDE_MAX_SECONDS}
                  step={0.5}
                  value={s.slide.duration}
                  onChange={(duration) => s.updateSlide(s.slide.id, { duration })}
                />
              </Input.Wrapper>
              <BackgroundForm background={s.slide.background} onChange={(background) => s.updateSlide(s.slide.id, { background })} />
            </>
          )}
          <Title order={3} fz="sm" c="dimmed">
            Story
          </Title>
          <MusicPanel />
        </Stack>
      </ScrollArea>
    </Card>
  )
}
