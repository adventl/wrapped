import { ActionIcon, Card, Divider, Group, Menu } from '@mantine/core'
import { IconCopy, IconPlus, IconTrash } from '@tabler/icons-react'
import { useShallow } from 'zustand/react/shallow'
import { TEMPLATES, type TemplateId } from '../model/templates'
import { useStory } from '../store'
import { PanelTitle } from './PanelTitle'
import { SlideStrip } from './SlideStrip'

/** The first column, the card list: every card in story order, with a minibar to add, duplicate and delete. */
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
      <PanelTitle id="timeline-heading">Card list</PanelTitle>
      <SlideStrip slides={s.slides} selected={s.selected} onSelect={s.select} onMove={s.moveSlide} />
      <Divider />
      <Group gap="xs" role="toolbar" aria-label="Cards">
        <Menu position="top-start">
          <Menu.Target>
            <ActionIcon variant="default" size="lg" title="Add a card after the selected one" aria-label="Add a card after the selected one">
              <IconPlus size={20} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {(Object.keys(TEMPLATES) as TemplateId[]).map((id) => (
              <Menu.Item key={id} onClick={() => s.addSlide(id)}>
                {TEMPLATES[id].label}
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
        <ActionIcon
          variant="default"
          size="lg"
          onClick={() => s.duplicateSlide(s.selected)}
          title={`Duplicate card ${n}`}
          aria-label={`Duplicate card ${n}`}
        >
          <IconCopy size={20} />
        </ActionIcon>
        <ActionIcon
          variant="default"
          size="lg"
          onClick={() => s.deleteSlide(s.selected)}
          disabled={s.slides.length <= 1}
          title={`Delete card ${n}`}
          aria-label={`Delete card ${n}`}
        >
          <IconTrash size={20} />
        </ActionIcon>
      </Group>
    </Card>
  )
}
