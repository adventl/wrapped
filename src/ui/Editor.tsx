import { ValueFormat, type MetricSlide } from '../model/schema'
import { slideModule } from '../slides/registry'
import { useShallow } from 'zustand/react/shallow'
import { useStory } from '../store'

const FORMAT_LABELS: Record<ValueFormat, string> = {
  plain: 'Plain (12,400)',
  thousands: 'Thousands (12.4K)',
  millions: 'Millions (1.2M)',
  percent: 'Percent (8.4%)',
}

export function Editor() {
  const { slides, selected, select, updateSlide } = useStory(
    useShallow((s) => ({ slides: s.project.slides, selected: s.selected, select: s.select, updateSlide: s.updateSlide })),
  )
  const slide = slides[selected]

  return (
    <section className="editor">
      <nav className="slide-tabs" aria-label="Slides">
        {slides.map((s, i) => {
          const missing = slideModule(s).missingFields(s)
          return (
            <button
              key={s.id}
              className={i === selected ? 'active' : ''}
              onClick={() => select(i)}
              title={missing.length ? `Missing: ${missing.join(', ')}` : undefined}
            >
              Slide {i + 1}
              {missing.length > 0 && <span className="warn" aria-label="has missing fields"> ⚠</span>}
            </button>
          )
        })}
      </nav>
      {slide && <MetricForm slide={slide} onChange={(patch) => updateSlide(selected, patch)} />}
    </section>
  )
}

function MetricForm({ slide, onChange }: { slide: MetricSlide; onChange: (patch: Partial<MetricSlide>) => void }) {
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
