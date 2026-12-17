import { ActionIcon, Button, ColorInput, Group, Input, NumberInput, SegmentedControl, Stack, TextInput } from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { MAX_CHART_POINTS, type ChartElement, type ChartPoint } from '../model/schema'
import type { FormParts } from './ElementForm'

/** A new chart's plot height, and a new progress bar's thickness, in px. */
const HEIGHT = { chart: 500, progress: 48 }

/** The settings of a Chart element, by section: its style, its points and its look. */
export function chartParts(element: ChartElement, onChange: (patch: Partial<ChartElement>) => void): FormParts {
  const setPoint = (i: number, patch: Partial<ChartPoint>) => onChange({ points: element.points.map((p, j) => (j === i ? { ...p, ...patch } : p)) })
  const progress = element.style === 'progress'
  return {
    content: (
      <>
        <Input.Wrapper label="Type">
          <SegmentedControl
            fullWidth
            value={element.style}
            onChange={(v) => {
              const style = v as ChartElement['style']
              if (style !== 'progress' && !progress) return onChange({ style })
              // A progress bar is much thinner than a chart, so switching between them resets the height,
              // and its value is a percent.
              const value = Math.min(Math.max(element.points[0].value, 0), 100)
              onChange(
                style === 'progress'
                  ? { style, height: HEIGHT.progress, points: element.points.map((p, i) => (i ? p : { ...p, value })) }
                  : { style, height: HEIGHT.chart },
              )
            }}
            data={[
              { value: 'bar', label: 'Bar' },
              { value: 'line', label: 'Line' },
              { value: 'progress', label: 'Progress' },
            ]}
          />
        </Input.Wrapper>
        {progress ? (
          <NumberInput label="Value (%)" min={0} max={100} clampBehavior="strict" value={element.points[0].value} onChange={(v) => typeof v === 'number' && setPoint(0, { value: v })} />
        ) : (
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
        )}
      </>
    ),
    style: progress ? (
      <>
        <NumberInput label="Thickness (px)" min={4} max={400} value={element.height} onChange={(v) => typeof v === 'number' && onChange({ height: v })} />
        <ColorInput label="Fill colour" format="hexa" value={element.color} onChange={(color) => onChange({ color })} />
        <ColorInput label="Track colour" format="hexa" value={element.track} onChange={(track) => onChange({ track })} />
      </>
    ) : (
      <>
        <NumberInput label="Height (px)" min={40} max={1600} value={element.height} onChange={(v) => typeof v === 'number' && onChange({ height: v })} />
        <ColorInput label="Colour" format="hexa" value={element.color} onChange={(color) => onChange({ color })} />
        <ColorInput label="Label colour" format="hexa" value={element.labelColor} onChange={(labelColor) => onChange({ labelColor })} />
      </>
    ),
  }
}
