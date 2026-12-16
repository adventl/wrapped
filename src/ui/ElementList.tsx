import { ActionIcon, Button, Group, Stack, Text, UnstyledButton } from '@mantine/core'
import { IconArrowDown, IconArrowUp, IconLetterT, IconPlus, IconTrash } from '@tabler/icons-react'
import { useShallow } from 'zustand/react/shallow'
import type { Element, Slide } from '../model/schema'
import { useStory } from '../store'

/** A short name for an element in the list. */
function elementName(el: Element): string {
  return el.text.trim() || 'Empty text'
}

/** The elements of a card, top of the list = drawn first (at the back). Click one to open its settings. */
export function ElementList({ slide }: { slide: Slide }) {
  const s = useStory(
    useShallow((s) => ({
      selectElement: s.selectElement,
      addText: s.addText,
      deleteElement: s.deleteElement,
      moveElement: s.moveElement,
    })),
  )
  const last = slide.elements.length - 1

  return (
    <Stack gap="xs">
      <Text size="sm" c="dimmed">
        {slide.elements.length ? 'Elements, from back to front' : 'No elements yet'}
      </Text>
      <Stack component="ol" gap={4} p={0} m={0} style={{ listStyle: 'none' }} aria-label="Elements">
        {slide.elements.map((el, i) => (
          <Group component="li" key={el.id} gap={4} wrap="nowrap" className="element-row">
            <UnstyledButton onClick={() => s.selectElement(el.id)} style={{ flex: 1, minWidth: 0 }} px="xs" py={6}>
              <Group gap="xs" wrap="nowrap">
                <IconLetterT size={16} aria-label="Text" />
                <Text size="sm" truncate>
                  {elementName(el)}
                </Text>
              </Group>
            </UnstyledButton>
            <ActionIcon variant="subtle" disabled={i === 0} onClick={() => s.moveElement(slide.id, i, i - 1)} aria-label="Move back">
              <IconArrowUp size={16} />
            </ActionIcon>
            <ActionIcon variant="subtle" disabled={i === last} onClick={() => s.moveElement(slide.id, i, i + 1)} aria-label="Move forward">
              <IconArrowDown size={16} />
            </ActionIcon>
            <ActionIcon variant="subtle" onClick={() => s.deleteElement(slide.id, el.id)} aria-label={`Delete ${elementName(el)}`}>
              <IconTrash size={16} />
            </ActionIcon>
          </Group>
        ))}
      </Stack>
      <Button variant="default" leftSection={<IconPlus size={16} />} onClick={s.addText}>
        Add text
      </Button>
    </Stack>
  )
}
