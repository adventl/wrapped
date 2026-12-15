import { ActionIcon, Button, Fieldset, Group, Input, NumberInput, Select, SimpleGrid, Slider, Stack, Text, TextInput } from '@mantine/core'
import { IconArrowDown, IconArrowUp, IconX } from '@tabler/icons-react'
import { RANKING_MAX_ITEMS, RANKING_MIN_ITEMS, ValueFormat, type RankingItem, type RankingSlide } from '../../model/schema'
import { newRankingItem, rankingDuration } from '../../slides/ranking'
import { ImagePicker } from '../ImagePicker'
import { FORMAT_LABELS } from './formatLabels'
import type { SlidePatch } from './index'

const LAYOUTS: Record<RankingSlide['layout'], string> = {
  list: 'Numbered list',
  bars: 'Bar chart (needs values)',
  grid: 'Image grid (needs images)',
}

export function RankingForm({ slide, onChange }: { slide: RankingSlide; onChange: (patch: SlidePatch<RankingSlide>) => void }) {
  const items = slide.items
  const setItems = (next: RankingItem[]) => onChange({ items: next })
  // Applied to the items as they are when the change lands, so an image that finishes loading later
  // doesn't undo edits made meanwhile, and still finds its item if it moved.
  const updateItem = (id: string, patch: Partial<RankingItem>) =>
    onChange((s) => ({ items: s.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }))
  const moveItem = (from: number, to: number) => {
    const next = [...items]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setItems(next)
  }
  const total = rankingDuration(slide)

  return (
    <Stack component="form" onSubmit={(e) => e.preventDefault()}>
      <TextInput
        label="Title"
        withAsterisk
        value={slide.title}
        placeholder="Your top 5 posts"
        onChange={(e) => onChange({ title: e.currentTarget.value })}
      />
      <SimpleGrid cols={2}>
        <Select
          label="Layout"
          allowDeselect={false}
          value={slide.layout}
          onChange={(layout) => layout && onChange({ layout })}
          data={Object.entries(LAYOUTS).map(([id, name]) => ({ value: id as RankingSlide['layout'], label: name }))}
        />
        <Select
          label="Reveal order"
          allowDeselect={false}
          value={slide.order}
          onChange={(order) => order && onChange({ order })}
          data={[
            { value: 'topDown' as const, label: 'Top-down (#1 first)' },
            { value: 'countdown' as const, label: 'Countdown (ends on #1)' },
          ]}
        />
      </SimpleGrid>
      <Select
        label="Value format"
        allowDeselect={false}
        value={slide.format}
        onChange={(format) => format && onChange({ format })}
        data={ValueFormat.options.map((f) => ({ value: f, label: FORMAT_LABELS[f] }))}
      />

      <Fieldset
        legend={
          <>
            Items, #1 first{' '}
            <Text component="span" c="red">
              *
            </Text>{' '}
            <Text component="span" size="sm" c="dimmed">
              ({RANKING_MIN_ITEMS} to {RANKING_MAX_ITEMS})
            </Text>
          </>
        }
      >
        <Stack component="ol" m={0} p={0} style={{ listStyle: 'none' }}>
          {items.map((item, i) => (
            <Stack component="li" key={item.id} gap="xs">
              <Group gap="xs" wrap="nowrap">
                <Text fw={800} c="dimmed" w={28} ta="center" aria-hidden="true">
                  {i + 1}
                </Text>
                <TextInput
                  flex={2}
                  aria-label={`Label of item ${i + 1}`}
                  placeholder="Label"
                  value={item.label}
                  onChange={(e) => updateItem(item.id, { label: e.currentTarget.value })}
                />
                <NumberInput
                  flex={1}
                  aria-label={`Value of item ${i + 1}`}
                  placeholder="Value"
                  inputMode="decimal"
                  value={item.value ?? ''}
                  onChange={(v) => updateItem(item.id, { value: typeof v === 'number' ? v : null })}
                />
              </Group>
              <Group gap="xs" pl={36}>
                <ActionIcon
                  variant="default"
                  size="lg"
                  onClick={() => moveItem(i, i - 1)}
                  disabled={i === 0}
                  aria-label={`Move item ${i + 1} up`}
                >
                  <IconArrowUp size={18} />
                </ActionIcon>
                <ActionIcon
                  variant="default"
                  size="lg"
                  onClick={() => moveItem(i, i + 1)}
                  disabled={i === items.length - 1}
                  aria-label={`Move item ${i + 1} down`}
                >
                  <IconArrowDown size={18} />
                </ActionIcon>
                <ActionIcon
                  variant="default"
                  size="lg"
                  onClick={() => setItems(items.filter((_, j) => j !== i))}
                  disabled={items.length <= RANKING_MIN_ITEMS}
                  aria-label={`Remove item ${i + 1}`}
                >
                  <IconX size={18} />
                </ActionIcon>
              </Group>
              <Group pl={36}>
                <ImagePicker assetId={item.imageId} label={`Image for item ${i + 1}`} onChange={(imageId) => updateItem(item.id, { imageId })} />
              </Group>
            </Stack>
          ))}
        </Stack>
        <Button
          variant="default"
          mt="md"
          onClick={() => setItems([...items, newRankingItem()])}
          disabled={items.length >= RANKING_MAX_ITEMS}
        >
          Add item
        </Button>
      </Fieldset>

      <Input.Wrapper
        label={`Duration: ${slide.duration} s`}
        description={total > slide.duration && `Stretched to ${total.toFixed(1)} s to reveal every item`}
      >
        <Slider
          thumbLabel="Duration"
          label={null}
          min={3}
          max={5}
          step={0.5}
          value={slide.duration}
          onChange={(duration) => onChange({ duration })}
        />
      </Input.Wrapper>
    </Stack>
  )
}
