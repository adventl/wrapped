import { ColorInput, Input, NumberInput, Slider } from '@mantine/core'
import type { ProgressElement } from '../model/schema'

/** The settings of a Progress bar element. */
export function ProgressForm({ element, onChange }: { element: ProgressElement; onChange: (patch: Partial<ProgressElement>) => void }) {
  return (
    <>
      <NumberInput label="Value (%)" min={0} max={100} clampBehavior="strict" value={element.value} onChange={(v) => typeof v === 'number' && onChange({ value: v })} />
      <Input.Wrapper label={`Width: ${Math.round(element.width * 100)}% of the card`}>
        <Slider thumbLabel="Width" label={null} min={0.05} max={2} step={0.05} value={element.width} onChange={(width) => onChange({ width })} />
      </Input.Wrapper>
      <NumberInput label="Thickness (px)" min={4} max={400} value={element.height} onChange={(v) => typeof v === 'number' && onChange({ height: v })} />
      <ColorInput label="Fill colour" format="hexa" value={element.color} onChange={(color) => onChange({ color })} />
      <ColorInput label="Track colour" format="hexa" value={element.track} onChange={(track) => onChange({ track })} />
    </>
  )
}
