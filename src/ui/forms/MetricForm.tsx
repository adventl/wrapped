import { ValueFormat, type MetricSlide } from '../../model/schema'
import { ImagePicker } from '../ImagePicker'
import { FORMAT_LABELS } from './formatLabels'

export function MetricForm({ slide, onChange }: { slide: MetricSlide; onChange: (patch: Partial<MetricSlide>) => void }) {
  return (
    <form className="form" onSubmit={(e) => e.preventDefault()}>
      <label>
        <span>
          Label <small>(optional kicker above the number)</small>
        </span>
        <input value={slide.label} onChange={(e) => onChange({ label: e.target.value })} />
      </label>
      <label>
        <span>
          Value <span className="req">*</span>
        </span>
        <input
          type="number"
          inputMode="decimal"
          value={slide.value ?? ''}
          onChange={(e) => onChange({ value: Number.isNaN(e.target.valueAsNumber) ? null : e.target.valueAsNumber })}
        />
      </label>
      <label>
        Format
        <select value={slide.format} onChange={(e) => onChange({ format: e.target.value as ValueFormat })}>
          {ValueFormat.options.map((f) => (
            <option key={f} value={f}>
              {FORMAT_LABELS[f]}
            </option>
          ))}
        </select>
      </label>
      <div className="row">
        <label>
          <span>
            Prefix <small>(e.g. $ or +)</small>
          </span>
          <input value={slide.prefix} onChange={(e) => onChange({ prefix: e.target.value })} />
        </label>
        <label>
          <span>
            Suffix <small>(e.g. hrs)</small>
          </span>
          <input value={slide.suffix} onChange={(e) => onChange({ suffix: e.target.value })} />
        </label>
      </div>
      <label>
        <span>
          Metric name <span className="req">*</span>
        </span>
        <input value={slide.metricName} onChange={(e) => onChange({ metricName: e.target.value })} />
      </label>
      <label>
        <span>
          Text <small>(optional)</small>
        </span>
        <textarea rows={2} value={slide.text} onChange={(e) => onChange({ text: e.target.value })} />
      </label>
      <fieldset>
        <legend>
          Image <small>(optional)</small>
        </legend>
        <ImagePicker
          assetId={slide.image?.assetId ?? null}
          label="Image"
          onChange={(assetId) => onChange({ image: assetId ? { assetId, placement: slide.image?.placement ?? 'card' } : null })}
        />
        {slide.image && (
          <label>
            Placement
            <select
              value={slide.image.placement}
              onChange={(e) => onChange({ image: { ...slide.image!, placement: e.target.value as 'card' | 'background' } })}
            >
              <option value="card">Card with the stat</option>
              <option value="background">Full background, with an overlay</option>
            </select>
          </label>
        )}
      </fieldset>
      <label>
        Duration: {slide.duration} s
        <input
          type="range"
          min={3}
          max={5}
          step={0.5}
          value={slide.duration}
          onChange={(e) => onChange({ duration: e.target.valueAsNumber })}
        />
      </label>
    </form>
  )
}
