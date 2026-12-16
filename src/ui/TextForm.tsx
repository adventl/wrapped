import { ColorInput, Input, NumberInput, SegmentedControl, Select, Slider, Stack, Switch, Textarea } from '@mantine/core'
import { FONT_IDS, FONTS } from '../model/fonts'
import type { TextElement } from '../model/schema'

const ALIGNS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Centre' },
  { value: 'right', label: 'Right' },
] as const

/** The settings of a Text element. Its position is set by dragging it on the preview. */
export function TextForm({ element, onChange }: { element: TextElement; onChange: (patch: Partial<TextElement>) => void }) {
  return (
    <Stack component="form" onSubmit={(e) => e.preventDefault()}>
      <Textarea label="Text" autosize minRows={1} value={element.text} onChange={(e) => onChange({ text: e.currentTarget.value })} />
      <Select
        label="Font"
        allowDeselect={false}
        value={element.font}
        onChange={(font) => font && onChange({ font: font as TextElement['font'] })}
        data={FONT_IDS.map((id) => ({ value: id, label: FONTS[id].label }))}
      />
      <Switch label="Bold" checked={element.bold} onChange={(e) => onChange({ bold: e.currentTarget.checked })} />
      <NumberInput label="Size (px)" min={8} max={600} value={element.size} onChange={(v) => typeof v === 'number' && onChange({ size: v })} />
      <ColorInput label="Colour" format="hexa" value={element.color} onChange={(color) => onChange({ color })} />
      <Input.Wrapper label="Alignment">
        <SegmentedControl fullWidth value={element.align} onChange={(align) => onChange({ align: align as TextElement['align'] })} data={[...ALIGNS]} />
      </Input.Wrapper>
      <Input.Wrapper label={`Wrap width: ${Math.round(element.width * 100)}% of the card`}>
        <Slider thumbLabel="Wrap width" label={null} min={0.1} max={1} step={0.05} value={element.width} onChange={(width) => onChange({ width })} />
      </Input.Wrapper>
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
