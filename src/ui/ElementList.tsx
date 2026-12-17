import { ActionIcon, Button, Group, Menu, Stack, Text, UnstyledButton } from '@mantine/core'
import {
  IconArrowDown,
  IconArrowUp,
  IconCarouselHorizontal,
  IconChartBar,
  IconLayoutGrid,
  IconLetterT,
  IconPhoto,
  IconPlus,
  IconProgress,
  IconStar,
  IconTrash,
} from '@tabler/icons-react'
import { useShallow } from 'zustand/react/shallow'
import { MAX_ELEMENTS, type Element, type Slide } from '../model/schema'
import { useStory } from '../store'
import { elementName } from './labels'

const TYPES = {
  text: { label: 'Text', Icon: IconLetterT },
  image: { label: 'Image', Icon: IconPhoto },
  icon: { label: 'Icon', Icon: IconStar },
  progress: { label: 'Progress bar', Icon: IconProgress },
  chart: { label: 'Chart', Icon: IconChartBar },
  carousel: { label: 'Carousel', Icon: IconCarouselHorizontal },
  grid: { label: 'Photo grid', Icon: IconLayoutGrid },
} as const

/** The elements of a card, front on top. Click one to open its settings below the list. */
export function ElementList({ slide, selectedId }: { slide: Slide; selectedId?: string }) {
  const s = useStory(
    useShallow((s) => ({
      selectElement: s.selectElement,
      addElement: s.addElement,
      deleteElement: s.deleteElement,
      moveElement: s.moveElement,
    })),
  )
  const last = slide.elements.length - 1
  const full = slide.elements.length >= MAX_ELEMENTS

  return (
    <Stack gap="xs">
      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          {slide.elements.length ? 'Elements, front on top' : 'No elements yet'}
        </Text>
        <Menu position="bottom-end">
          <Menu.Target>
            <Button variant="subtle" size="compact-sm" leftSection={<IconPlus size={16} />} disabled={full}>
              Add
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            {(Object.keys(TYPES) as Element['type'][]).map((type) => {
              const { label, Icon } = TYPES[type]
              return (
                <Menu.Item key={type} leftSection={<Icon size={16} />} onClick={() => s.addElement(type)}>
                  {label}
                </Menu.Item>
              )
            })}
          </Menu.Dropdown>
        </Menu>
      </Group>
      <Stack component="ol" gap={0} className="element-list" aria-label="Elements">
        {slide.elements
          .map((el, i) => ({ el, i }))
          .reverse()
          .map(({ el, i }) => {
            const { label, Icon } = TYPES[el.type]
            const selected = el.id === selectedId
            return (
              <Group
                component="li"
                key={el.id}
                gap={4}
                wrap="nowrap"
                pr={4}
                className="element-row"
                data-selected={selected || undefined}
              >
                <UnstyledButton
                  onClick={() => s.selectElement(el.id)}
                  aria-current={selected ? 'true' : undefined}
                  style={{ flex: 1, minWidth: 0 }}
                  px="xs"
                  py={6}
                >
                  <Group gap="xs" wrap="nowrap">
                    <Icon size={16} aria-label={label} style={{ flex: 'none' }} />
                    <Text size="sm" fw={selected ? 600 : undefined} truncate>
                      {elementName(el)}
                    </Text>
                  </Group>
                </UnstyledButton>
                <ActionIcon variant="subtle" disabled={i === last} onClick={() => s.moveElement(slide.id, i, i + 1)} aria-label="Bring forward">
                  <IconArrowUp size={16} />
                </ActionIcon>
                <ActionIcon variant="subtle" disabled={i === 0} onClick={() => s.moveElement(slide.id, i, i - 1)} aria-label="Send backward">
                  <IconArrowDown size={16} />
                </ActionIcon>
                <ActionIcon variant="subtle" onClick={() => s.deleteElement(slide.id, el.id)} aria-label={`Delete ${elementName(el)}`}>
                  <IconTrash size={16} />
                </ActionIcon>
              </Group>
            )
          })}
      </Stack>
      {full && (
        <Text size="sm" c="dimmed">
          A card holds up to {MAX_ELEMENTS} elements.
        </Text>
      )}
    </Stack>
  )
}
