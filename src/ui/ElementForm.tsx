import { NumberInput, Stack } from '@mantine/core'
import type { Element } from '../model/schema'
import { IconForm } from './IconForm'
import { ImageForm } from './ImageForm'
import { TextForm } from './TextForm'

/** The settings of an element: those of its type, then when it enters. Its position is set by dragging it on the preview. */
export function ElementForm({ element, onChange }: { element: Element; onChange: (patch: Partial<Element>) => void }) {
  return (
    <Stack component="form" onSubmit={(e) => e.preventDefault()}>
      {element.type === 'text' && <TextForm element={element} onChange={onChange} />}
      {element.type === 'image' && <ImageForm element={element} onChange={onChange} />}
      {element.type === 'icon' && <IconForm element={element} onChange={onChange} />}
      <NumberInput
        label="Enters at (s)"
        description="Seconds into the card"
        min={0}
        step={0.1}
        decimalScale={2}
        value={element.start}
        onChange={(v) => typeof v === 'number' && onChange({ start: Math.max(0, v) })}
      />
    </Stack>
  )
}
