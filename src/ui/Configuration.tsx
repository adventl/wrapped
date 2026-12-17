import { Anchor, Breadcrumbs, Card, Divider, Input, ScrollArea, Slider, Stack, Text, Title } from '@mantine/core'
import { useShallow } from 'zustand/react/shallow'
import { SLIDE_MAX_SECONDS, SLIDE_MIN_SECONDS } from '../model/schema'
import { animatedElement } from '../render/keyframes'
import { slideSpans } from '../render/timeline'
import { slideTime, useStory } from '../store'
import { BackgroundForm } from './BackgroundForm'
import { ElementList } from './ElementList'
import { ElementForm } from './ElementForm'
import { elementName } from './labels'

/**
 * The third column: the selected card's elements, then the selected element's settings,
 * or the card's own settings when no element is selected.
 */
export function Configuration() {
  const s = useStory(
    useShallow((s) => ({
      slide: s.project.slides[s.selected],
      selected: s.selected,
      selectedElement: s.selectedElement,
      selectElement: s.selectElement,
      updateSlide: s.updateSlide,
      setAllBackgrounds: s.setAllBackgrounds,
      updateElement: s.updateElement,
      seek: s.seek,
      slideStart: slideSpans(s.project)[s.selected]?.start ?? 0,
      // Only while an element's settings are open, so playback doesn't re-render the element list.
      t: s.selectedElement ? slideTime(s, s.project.slides[s.selected]?.id) : 0,
    })),
  )
  const element = s.slide?.elements.find((el) => el.id === s.selectedElement)
  const card = `Card ${s.selected + 1}`

  return (
    <Card component="section" withBorder radius="md" className="panel configuration" aria-labelledby="configuration-heading">
      <ScrollArea className="panel-scroll" offsetScrollbars="present">
        <Stack>
          <Title id="configuration-heading" order={2} fz="sm">
            <Breadcrumbs separator="›" separatorMargin={6} styles={{ root: { flexWrap: 'nowrap' } }}>
              {element ? (
                // Back to the card's own settings.
                <Anchor component="button" fz="sm" fw={700} c="inherit" onClick={() => s.selectElement(null)}>
                  {card}
                </Anchor>
              ) : (
                <span>{card}</span>
              )}
              {element && (
                <Text span fz="sm" c="dimmed" truncate>
                  {elementName(element)}
                </Text>
              )}
            </Breadcrumbs>
          </Title>
          {s.slide && <ElementList slide={s.slide} selectedId={element?.id} />}
          <Divider />
          {s.slide && element && (
            <ElementForm
              key={element.id}
              element={animatedElement(element, s.t)}
              t={s.t}
              duration={s.slide.duration}
              onChange={(patch) => s.updateElement(s.slide.id, element.id, patch)}
              onSeek={(t) => s.seek(s.slideStart + t)}
            />
          )}
          {s.slide && !element && (
            <>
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
              <BackgroundForm
                background={s.slide.background}
                onChange={(background) => s.updateSlide(s.slide.id, { background })}
                onApplyToAll={() => s.setAllBackgrounds(s.slide.background)}
              />
            </>
          )}
        </Stack>
      </ScrollArea>
    </Card>
  )
}
