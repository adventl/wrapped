import { Input, NumberInput, SegmentedControl, Slider } from '@mantine/core'
import { MAX_COLUMNS, MAX_PHOTOS, SPEEDS, type ImageElement, type ImageLayout } from '../model/schema'
import type { FormParts } from './ElementForm'
import { ImagePicker } from './ImagePicker'
import { PhotosPicker } from './PhotosPicker'

const capitalise = (s: string) => s[0].toUpperCase() + s.slice(1)

/** The settings of an Image element, by section: its layout decides which apply. */
export function imageParts(element: ImageElement, onChange: (patch: Partial<ImageElement>) => void): FormParts {
  const { layout } = element
  return {
    content: (
      <>
        <Input.Wrapper label="Layout">
          <SegmentedControl
            fullWidth
            value={layout}
            // Photos past what the new layout holds are dropped. Only Single keeps the photo's own shape.
            onChange={(v) =>
              onChange({
                layout: v as ImageLayout,
                assetIds: element.assetIds.slice(0, MAX_PHOTOS[v as ImageLayout]),
                ...(v !== 'single' && element.shape === 'original' && { shape: v === 'grid' ? 'square' : 'rectangle' }),
              })
            }
            data={[
              { value: 'single', label: 'Single' },
              { value: 'grid', label: 'Grid' },
              { value: 'carousel', label: 'Carousel' },
              { value: 'slide', label: 'Slide' },
            ]}
          />
        </Input.Wrapper>
        {layout === 'single' ? (
          <ImagePicker assetId={element.assetIds[0] ?? null} label="Image" onChange={(id) => onChange({ assetIds: id ? [id] : [] })} />
        ) : (
          <PhotosPicker
            assetIds={element.assetIds}
            max={MAX_PHOTOS[layout]}
            onChange={(assetIds) => onChange({ assetIds })}
            stopOn={element.stopOn}
            onStopOnChange={(stopOn) => onChange({ stopOn })}
          />
        )}
      </>
    ),
    style: (
      <>
        <Input.Wrapper label="Shape">
          <SegmentedControl
            fullWidth
            value={element.shape}
            onChange={(shape) => onChange({ shape: shape as ImageElement['shape'] })}
            data={[
              ...(layout === 'single' ? [{ value: 'original', label: 'Original' }] : []),
              { value: 'square', label: 'Square' },
              { value: 'rectangle', label: 'Rectangle' },
            ]}
          />
        </Input.Wrapper>
        <Input.Wrapper label={`Corner rounding: ${element.radius} px`}>
          <Slider thumbLabel="Corner rounding" label={null} min={0} max={300} step={4} value={element.radius} onChange={(radius) => onChange({ radius })} />
        </Input.Wrapper>
        {layout === 'grid' && (
          <NumberInput label="Columns" min={1} max={MAX_COLUMNS} clampBehavior="strict" allowDecimal={false} value={element.columns} onChange={(v) => typeof v === 'number' && onChange({ columns: v })} />
        )}
        {layout !== 'single' && <NumberInput label="Gap (px)" min={0} max={400} value={element.gap} onChange={(v) => typeof v === 'number' && onChange({ gap: v })} />}
      </>
    ),
    animation:
      layout === 'grid' ? (
        <Input.Wrapper label="Entrance">
          <SegmentedControl
            fullWidth
            value={element.entrance}
            onChange={(entrance) => onChange({ entrance: entrance as ImageElement['entrance'] })}
            data={[
              { value: 'pop', label: 'Pop' },
              { value: 'fade', label: 'Fade' },
              { value: 'flip', label: 'Flip' },
            ]}
          />
        </Input.Wrapper>
      ) : layout !== 'single' ? (
        <Input.Wrapper label={layout === 'carousel' ? 'Turn speed' : 'Slide speed'}>
          <SegmentedControl fullWidth value={element.speed} onChange={(speed) => onChange({ speed: speed as ImageElement['speed'] })} data={SPEEDS.map((v) => ({ value: v, label: capitalise(v) }))} />
        </Input.Wrapper>
      ) : undefined,
  }
}
