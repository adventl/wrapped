import { Input, NumberInput, SegmentedControl, Slider } from '@mantine/core'
import { MAX_CAROUSEL_PHOTOS, MAX_GRID_PHOTOS, SPEEDS, type CarouselElement, type GridElement } from '../model/schema'
import { PhotosPicker } from './PhotosPicker'

const capitalise = (s: string) => s[0].toUpperCase() + s.slice(1)

/** The settings of a Carousel or Photo grid element. */
export function PhotosForm({ element, onChange }: { element: CarouselElement | GridElement; onChange: (patch: Partial<CarouselElement> | Partial<GridElement>) => void }) {
  const carousel = element.type === 'carousel'
  return (
    <>
      <PhotosPicker assetIds={element.assetIds} max={carousel ? MAX_CAROUSEL_PHOTOS : MAX_GRID_PHOTOS} onChange={(assetIds) => onChange({ assetIds })} />
      {carousel ? (
        <Input.Wrapper label="Turn speed">
          <SegmentedControl fullWidth value={element.speed} onChange={(speed) => onChange({ speed: speed as CarouselElement['speed'] })} data={SPEEDS.map((v) => ({ value: v, label: capitalise(v) }))} />
        </Input.Wrapper>
      ) : (
        <>
          <Input.Wrapper label="Animation">
            <SegmentedControl
              fullWidth
              value={element.animation}
              onChange={(animation) => onChange({ animation: animation as GridElement['animation'] })}
              data={[
                { value: 'pop', label: 'Pop' },
                { value: 'fade', label: 'Fade' },
                { value: 'flip', label: 'Flip' },
              ]}
            />
          </Input.Wrapper>
          <NumberInput label="Columns" min={1} max={4} clampBehavior="strict" allowDecimal={false} value={element.columns} onChange={(v) => typeof v === 'number' && onChange({ columns: v })} />
          <NumberInput label="Gap (px)" min={0} max={200} value={element.gap} onChange={(v) => typeof v === 'number' && onChange({ gap: v })} />
        </>
      )}
      <Input.Wrapper label={`${carousel ? 'Photo width' : 'Width'}: ${Math.round(element.width * 100)}% of the card`}>
        <Slider thumbLabel="Width" label={null} min={0.05} max={carousel ? 1 : 2} step={0.05} value={element.width} onChange={(width) => onChange({ width })} />
      </Input.Wrapper>
      <Input.Wrapper label={`Corner rounding: ${element.radius} px`}>
        <Slider thumbLabel="Corner rounding" label={null} min={0} max={300} step={4} value={element.radius} onChange={(radius) => onChange({ radius })} />
      </Input.Wrapper>
    </>
  )
}
