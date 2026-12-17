import { Box, Fieldset, Group, Input, NumberInput, Slider, Stack, Text } from '@mantine/core'
import type { ReactNode } from 'react'
import { ELEMENT_MIN_SECONDS, type Element, type KeyframeSetting } from '../model/schema'
import { chartParts } from './ChartForm'
import { iconParts } from './IconForm'
import { imageParts } from './ImageForm'
import { KeyframeButtons } from './KeyframeButtons'
import { textParts } from './TextForm'

/** An element type's own settings: what it shows, how it looks, and how it moves by itself. */
export interface FormParts {
  content: ReactNode
  style?: ReactNode
  animation?: ReactNode
}

interface Props {
  /** The element as it is at the playhead. */
  element: Element
  /** The playhead, in seconds into the card. */
  t: number
  /** The card's length, in seconds. */
  duration: number
  onChange: (patch: Partial<Element>) => void
  onSeek: (t: number) => void
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Fieldset legend={title} variant="unstyled" styles={{
        legend: {
          fontWeight: 700,
          fontSize: 'var(--mantine-font-size-xs)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: 'var(--mantine-color-dimmed)',
          marginBottom: 'var(--mantine-spacing-xs)',
        },
      }}>
      <Stack gap="sm">{children}</Stack>
    </Fieldset>
  )
}

function typeParts(element: Element, onChange: (patch: Partial<Element>) => void): FormParts {
  if (element.type === 'text') return textParts(element, onChange)
  if (element.type === 'image') return imageParts(element, onChange)
  if (element.type === 'icon') return iconParts(element, onChange)
  return chartParts(element, onChange)
}

/** The Size control: font or icon size in px, otherwise width as a share of the card. */
function SizeControl({ element, onChange }: Pick<Props, 'element' | 'onChange'>) {
  if (element.type === 'text' || element.type === 'icon') {
    return (
      <NumberInput
        label="Size (px)"
        min={8}
        max={element.type === 'text' ? 600 : 1200}
        value={element.size}
        onChange={(v) => typeof v === 'number' && onChange({ size: v })}
      />
    )
  }
  // Carousel and slide widths are of one photo.
  const perPhoto = element.type === 'image' && (element.layout === 'carousel' || element.layout === 'slide')
  return (
    <Input.Wrapper label={`${perPhoto ? 'Photo width' : 'Width'}: ${Math.round(element.width * 100)}% of the card`}>
      <Slider thumbLabel="Width" label={null} min={0.05} max={perPhoto ? 1 : 2} step={0.05} value={element.width} onChange={(width) => onChange({ width })} />
    </Input.Wrapper>
  )
}

/**
 * The settings of an element, in the same sections for every type: Content, Style,
 * Transform (the settings that can be keyframed, each with its keyframe buttons),
 * Animation and Timing. Position is set by dragging the element on the preview.
 */
export function ElementForm({ element, t, duration, onChange, onSeek }: Props) {
  const parts = typeParts(element, onChange)
  const keyframed = (setting: KeyframeSetting, control: ReactNode) => (
    <Group align="flex-end" wrap="nowrap" gap="xs">
      <Box style={{ flex: 1, minWidth: 0 }}>{control}</Box>
      <KeyframeButtons element={element} setting={setting} t={t} onChange={onChange} onSeek={onSeek} />
    </Group>
  )

  return (
    <Stack component="form" onSubmit={(e) => e.preventDefault()}>
      <Section title="Content">{parts.content}</Section>
      {parts.style && <Section title="Style">{parts.style}</Section>}
      <Section title="Transform">
        <Text size="xs" c="dimmed">
          The diamonds add a keyframe at the playhead. Once a setting has one, changing it adds another.
        </Text>
        {keyframed(
          'position',
          <Box>
            <Text size="sm" fw={500}>
              Position
            </Text>
            <Text size="xs" c="dimmed">
              Drag it on the preview
            </Text>
          </Box>,
        )}
        {keyframed('size', <SizeControl element={element} onChange={onChange} />)}
        {keyframed(
          'rotation',
          <Input.Wrapper label={`Rotation: ${Math.round(element.rotation)}°`}>
            <Slider thumbLabel="Rotation" label={null} min={-180} max={180} step={1} value={element.rotation} onChange={(rotation) => onChange({ rotation })} />
          </Input.Wrapper>,
        )}
        {keyframed(
          'opacity',
          <Input.Wrapper label={`Opacity: ${Math.round(element.opacity * 100)}%`}>
            <Slider thumbLabel="Opacity" label={null} min={0} max={1} step={0.01} value={element.opacity} onChange={(opacity) => onChange({ opacity })} />
          </Input.Wrapper>,
        )}
      </Section>
      {parts.animation && <Section title="Animation">{parts.animation}</Section>}
      <Section title="Timing">
        <Group grow>
          {/* Kept in order and within the card: a value out of range is clamped as the field loses focus. */}
          <NumberInput
            label="Start (s)"
            min={0}
            max={Math.max(0, Math.min(element.end, duration) - ELEMENT_MIN_SECONDS)}
            step={0.1}
            decimalScale={2}
            value={element.start}
            onChange={(v) => typeof v === 'number' && onChange({ start: v })}
          />
          <NumberInput
            label="End (s)"
            min={element.start + ELEMENT_MIN_SECONDS}
            max={duration}
            step={0.1}
            decimalScale={2}
            value={Math.min(element.end, duration)}
            onChange={(v) => typeof v === 'number' && onChange({ end: v })}
          />
        </Group>
      </Section>
    </Stack>
  )
}
