import { Input, Slider } from '@mantine/core'
import type { ImageElement } from '../model/schema'
import { ImagePicker } from './ImagePicker'

/** The settings of an Image element. */
export function ImageForm({ element, onChange }: { element: ImageElement; onChange: (patch: Partial<ImageElement>) => void }) {
  return (
    <>
      <ImagePicker assetId={element.assetId} label="Image" onChange={(assetId) => onChange({ assetId })} />
      <Input.Wrapper label={`Width: ${Math.round(element.width * 100)}% of the card`}>
        <Slider thumbLabel="Width" label={null} min={0.05} max={2} step={0.05} value={element.width} onChange={(width) => onChange({ width })} />
      </Input.Wrapper>
      <Input.Wrapper label={`Corner rounding: ${element.radius} px`}>
        <Slider thumbLabel="Corner rounding" label={null} min={0} max={300} step={4} value={element.radius} onChange={(radius) => onChange({ radius })} />
      </Input.Wrapper>
    </>
  )
}
