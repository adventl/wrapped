import { Group, Input, NumberInput, Slider, Stack, Text } from '@mantine/core'
import { KEYFRAME_SETTINGS, type Element } from '../model/schema'
import { IconForm } from './IconForm'
import { ChartForm } from './ChartForm'
import { ImageForm } from './ImageForm'
import { KeyframeButtons } from './KeyframeButtons'
import { SETTING_LABELS } from './labels'
import { PhotosForm } from './PhotosForm'
import { ProgressForm } from './ProgressForm'
import { TextForm } from './TextForm'

interface Props {
  /** The element as it is at the playhead. */
  element: Element
  /** The playhead, in seconds into the card. */
  t: number
  onChange: (patch: Partial<Element>) => void
  onSeek: (t: number) => void
}

/**
 * The settings of an element: those of its type, rotation and opacity, its keyframes,
 * then when it's on the card. Its position is set by dragging it on the preview.
 */
export function ElementForm({ element, t, onChange, onSeek }: Props) {
  return (
    <Stack component="form" onSubmit={(e) => e.preventDefault()}>
      {element.type === 'text' && <TextForm element={element} onChange={onChange} />}
      {element.type === 'image' && <ImageForm element={element} onChange={onChange} />}
      {element.type === 'icon' && <IconForm element={element} onChange={onChange} />}
      {element.type === 'progress' && <ProgressForm element={element} onChange={onChange} />}
      {element.type === 'chart' && <ChartForm element={element} onChange={onChange} />}
      {(element.type === 'carousel' || element.type === 'grid') && <PhotosForm element={element} onChange={onChange} />}
      <Input.Wrapper label={`Rotation: ${Math.round(element.rotation)}°`}>
        <Slider thumbLabel="Rotation" label={null} min={-180} max={180} step={1} value={element.rotation} onChange={(rotation) => onChange({ rotation })} />
      </Input.Wrapper>
      <Input.Wrapper label={`Opacity: ${Math.round(element.opacity * 100)}%`}>
        <Slider thumbLabel="Opacity" label={null} min={0} max={1} step={0.01} value={element.opacity} onChange={(opacity) => onChange({ opacity })} />
      </Input.Wrapper>
      <Input.Wrapper label="Keyframes" description="At the playhead. Once a setting has one, changing it adds another.">
        {KEYFRAME_SETTINGS.map((setting) => (
          <Group key={setting} justify="space-between">
            <Text size="sm">{SETTING_LABELS[setting]}</Text>
            <KeyframeButtons element={element} setting={setting} t={t} onChange={onChange} onSeek={onSeek} />
          </Group>
        ))}
      </Input.Wrapper>
      <Group grow>
        <NumberInput
          label="Start (s)"
          min={0}
          step={0.1}
          decimalScale={2}
          value={element.start}
          onChange={(v) => typeof v === 'number' && onChange({ start: Math.max(0, v) })}
        />
        <NumberInput
          label="End (s)"
          min={0}
          step={0.1}
          decimalScale={2}
          value={element.end}
          onChange={(v) => typeof v === 'number' && onChange({ end: Math.max(0, v) })}
        />
      </Group>
    </Stack>
  )
}
