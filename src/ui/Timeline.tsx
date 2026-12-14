import { ActionIcon, Card, Divider, Group, Menu } from '@mantine/core'
import { IconCopy, IconPlus, IconTrash } from '@tabler/icons-react'
import { useShallow } from 'zustand/react/shallow'
import { slideTypes } from '../slides/registry'
import { useStory } from '../store'
import { PanelTitle } from './PanelTitle'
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
  const n = s.selected + 1

  return (
    <Card component="section" withBorder radius="md" className="panel timeline" aria-labelledby="timeline-heading">
      <PanelTitle id="timeline-heading">Timeline</PanelTitle>
      <SlideStrip slides={s.slides} selected={s.selected} onSelect={s.select} onMove={s.moveSlide} />
      <Divider />
      <Group gap="xs" role="toolbar" aria-label="Slides">
        <Menu position="top-start">
          <Menu.Target>
            <ActionIcon variant="default" size="lg" title="Add a slide after the selected one" aria-label="Add a slide after the selected one">
              <IconPlus size={20} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {Object.values(slideTypes).map((m) => (
              <Menu.Item key={m.type} onClick={() => s.addSlide(m.type)}>
                {m.label} slide
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
        <ActionIcon
          variant="default"
          size="lg"
          onClick={() => s.duplicateSlide(s.selected)}
          title={`Duplicate slide ${n}`}
          aria-label={`Duplicate slide ${n}`}
        >
          <IconCopy size={20} />
        </ActionIcon>
        <ActionIcon
          variant="default"
          size="lg"
          onClick={() => s.deleteSlide(s.selected)}
          disabled={s.slides.length <= 1}
          title={`Delete slide ${n}`}
          aria-label={`Delete slide ${n}`}
        >
          <IconTrash size={20} />
        </ActionIcon>
      </Group>
    </Card>
  )
}
