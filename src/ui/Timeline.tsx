import { ActionIcon, Card, Divider, Group, Menu } from '@mantine/core'
import { IconCopy, IconPlus, IconTrash } from '@tabler/icons-react'
import { useShallow } from 'zustand/react/shallow'
import { TEMPLATES, type TemplateId } from '../model/templates'
import { useStory } from '../store'
import { PanelTitle } from './PanelTitle'
import { SlideStrip } from './SlideStrip'

/** The first column, the card list: every card in story order, with + in the title to add a card, and a minibar to duplicate and delete. */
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
      <Group justify="space-between" wrap="nowrap">
        <PanelTitle id="timeline-heading">Cards</PanelTitle>
        <Menu position="bottom-end">
          <Menu.Target>
            <ActionIcon variant="subtle" title="Add a card after the selected one" aria-label="Add a card after the selected one">
              <IconPlus size={18} />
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
      </Group>
      <SlideStrip slides={s.slides} selected={s.selected} onSelect={s.select} onMove={s.moveSlide} />
      <Divider />
      <Group gap="xs" role="toolbar" aria-label="Cards">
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
