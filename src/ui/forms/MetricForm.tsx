import { Fieldset, Input, NumberInput, Select, SimpleGrid, Slider, Stack, Textarea, TextInput } from '@mantine/core'
import { ValueFormat, type MetricSlide } from '../../model/schema'
import { ImagePicker } from '../ImagePicker'
import { FORMAT_LABELS } from './formatLabels'

export function MetricForm({ slide, onChange }: { slide: MetricSlide; onChange: (patch: Partial<MetricSlide>) => void }) {
  return (
    <Stack component="form" onSubmit={(e) => e.preventDefault()}>
      <TextInput
        label="Label"
        description="Optional kicker above the number"
        value={slide.label}
        onChange={(e) => onChange({ label: e.currentTarget.value })}
      />
      <NumberInput
        label="Value"
        withAsterisk
        inputMode="decimal"
        value={slide.value ?? ''}
        onChange={(v) => onChange({ value: typeof v === 'number' ? v : null })}
      />
      <Select
        label="Format"
        allowDeselect={false}
        value={slide.format}
        onChange={(format) => format && onChange({ format })}
        data={ValueFormat.options.map((f) => ({ value: f, label: FORMAT_LABELS[f] }))}
      />
      <SimpleGrid cols={2}>
        <TextInput
          label="Prefix"
          description="e.g. $ or +"
          value={slide.prefix}
          onChange={(e) => onChange({ prefix: e.currentTarget.value })}
        />
        <TextInput
          label="Suffix"
          description="e.g. hrs"
          value={slide.suffix}
          onChange={(e) => onChange({ suffix: e.currentTarget.value })}
        />
      </SimpleGrid>
      <TextInput
        label="Metric name"
        withAsterisk
        value={slide.metricName}
        onChange={(e) => onChange({ metricName: e.currentTarget.value })}
      />
      <Textarea
        label="Text"
        description="Optional"
        rows={2}
        value={slide.text}
        onChange={(e) => onChange({ text: e.currentTarget.value })}
      />
      <Fieldset legend="Image (optional)">
        <Stack>
          <ImagePicker
            assetId={slide.image?.assetId ?? null}
            label="Image"
            onChange={(assetId) => onChange({ image: assetId ? { assetId, placement: slide.image?.placement ?? 'card' } : null })}
          />
          {slide.image && (
            <Select
              label="Placement"
              allowDeselect={false}
              value={slide.image.placement}
              onChange={(placement) => placement && onChange({ image: { ...slide.image!, placement } })}
              data={[
                { value: 'card' as const, label: 'Card with the stat' },
                { value: 'background' as const, label: 'Full background, with an overlay' },
              ]}
            />
          )}
        </Stack>
      </Fieldset>
      <Input.Wrapper label={`Duration: ${slide.duration} s`}>
        <Slider
          thumbLabel="Duration"
          label={null}
          min={3}
          max={5}
          step={0.5}
          value={slide.duration}
          onChange={(duration) => onChange({ duration })}
        />
      </Input.Wrapper>
    </Stack>
  )
}
