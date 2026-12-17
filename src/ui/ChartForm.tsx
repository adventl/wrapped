import { ActionIcon, Button, ColorInput, Group, Input, NumberInput, SegmentedControl, Slider, Stack, TextInput } from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { MAX_CHART_POINTS, type ChartElement, type ChartPoint } from '../model/schema'

/** The settings of a Chart element: its style, its points and its look. */
export function ChartForm({ element, onChange }: { element: ChartElement; onChange: (patch: Partial<ChartElement>) => void }) {
  const setPoint = (i: number, patch: Partial<ChartPoint>) => onChange({ points: element.points.map((p, j) => (j === i ? { ...p, ...patch } : p)) })
  return (
    <>
      <SegmentedControl
        fullWidth
        value={element.style}
        onChange={(style) => onChange({ style: style as ChartElement['style'] })}
        data={[
          { value: 'bar', label: 'Bar' },
          { value: 'line', label: 'Line' },
        ]}
      />
      <Input.Wrapper label="Points" description="A label and a value each, left to right">
        <Stack gap={4} mt={4}>
          {element.points.map((p, i) => (
            <Group key={i} gap={4} wrap="nowrap">
              <TextInput aria-label={`Label ${i + 1}`} placeholder="Label" value={p.label} onChange={(e) => setPoint(i, { label: e.currentTarget.value })} style={{ flex: 1 }} />
              <NumberInput aria-label={`Value ${i + 1}`} placeholder="Value" value={p.value} onChange={(v) => typeof v === 'number' && setPoint(i, { value: v })} style={{ flex: 1 }} />
              <ActionIcon
                variant="subtle"
                disabled={element.points.length <= 1}
                onClick={() => onChange({ points: element.points.filter((_, j) => j !== i) })}
                aria-label={`Delete point ${i + 1}`}
              >
                <IconTrash size={16} />
              </ActionIcon>
            </Group>
          ))}
          <Button
            variant="subtle"
            size="compact-sm"
            leftSection={<IconPlus size={16} />}
            disabled={element.points.length >= MAX_CHART_POINTS}
            onClick={() => onChange({ points: [...element.points, { label: '', value: 0 }] })}
            style={{ alignSelf: 'flex-start' }}
          >
            Add point
          </Button>
        </Stack>
      </Input.Wrapper>
      <Input.Wrapper label={`Width: ${Math.round(element.width * 100)}% of the card`}>
        <Slider thumbLabel="Width" label={null} min={0.05} max={2} step={0.05} value={element.width} onChange={(width) => onChange({ width })} />
      </Input.Wrapper>
      <NumberInput label="Height (px)" min={40} max={1600} value={element.height} onChange={(v) => typeof v === 'number' && onChange({ height: v })} />
      <ColorInput label="Colour" format="hexa" value={element.color} onChange={(color) => onChange({ color })} />
      <ColorInput label="Label colour" format="hexa" value={element.labelColor} onChange={(labelColor) => onChange({ labelColor })} />
    </>
  )
}
