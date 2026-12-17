import { ColorInput, Input, SegmentedControl, Select, Slider, Switch, Textarea } from '@mantine/core'
import { FONT_IDS, FONTS } from '../model/fonts'
import type { TextElement } from '../model/schema'
import { TEXT_ANIMATIONS, TEXT_ANIMATION_IDS } from '../model/textAnimations'
import type { FormParts } from './ElementForm'

const ALIGNS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Centre' },
  { value: 'right', label: 'Right' },
] as const

/** The settings of a Text element, by section. */
export function textParts(element: TextElement, onChange: (patch: Partial<TextElement>) => void): FormParts {
  return {
    content: <Textarea label="Text" autosize minRows={1} value={element.text} onChange={(e) => onChange({ text: e.currentTarget.value })} />,
    style: (
      <>
        <Select
          label="Font"
          allowDeselect={false}
          value={element.font}
          onChange={(font) => font && onChange({ font: font as TextElement['font'] })}
          data={FONT_IDS.map((id) => ({ value: id, label: FONTS[id].label }))}
        />
        <Switch label="Bold" checked={element.bold} onChange={(e) => onChange({ bold: e.currentTarget.checked })} />
        <ColorInput label="Colour" format="hexa" value={element.color} onChange={(color) => onChange({ color })} />
        <Input.Wrapper label="Alignment">
          <SegmentedControl fullWidth value={element.align} onChange={(align) => onChange({ align: align as TextElement['align'] })} data={[...ALIGNS]} />
        </Input.Wrapper>
        <Input.Wrapper label={`Wrap width: ${Math.round(element.width * 100)}% of the card`}>
          <Slider thumbLabel="Wrap width" label={null} min={0.1} max={1} step={0.05} value={element.width} onChange={(width) => onChange({ width })} />
        </Input.Wrapper>
      </>
    ),
    animation: (
      <Select
        label="Entrance"
        allowDeselect={false}
        value={element.animation}
        onChange={(animation) => animation && onChange({ animation: animation as TextElement['animation'] })}
        data={TEXT_ANIMATION_IDS.map((id) => ({ value: id, label: TEXT_ANIMATIONS[id] }))}
      />
    ),
  }
}
