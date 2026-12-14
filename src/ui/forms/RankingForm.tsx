import { RANKING_MAX_ITEMS, RANKING_MIN_ITEMS, ValueFormat, type RankingItem, type RankingSlide } from '../../model/schema'
import { newRankingItem, rankingDuration } from '../../slides/ranking'
import { ImagePicker } from '../ImagePicker'
import { FORMAT_LABELS } from './formatLabels'

const LAYOUTS: Record<RankingSlide['layout'], string> = {
  list: 'Numbered list',
  bars: 'Bar chart (needs values)',
  grid: 'Image grid (needs images)',
}

export function RankingForm({ slide, onChange }: { slide: RankingSlide; onChange: (patch: Partial<RankingSlide>) => void }) {
  const items = slide.items
  const setItems = (next: RankingItem[]) => onChange({ items: next })
  const updateItem = (i: number, patch: Partial<RankingItem>) => setItems(items.map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const moveItem = (from: number, to: number) => {
    const next = [...items]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setItems(next)
  }
  const total = rankingDuration(slide)

  return (
    <form className="form" onSubmit={(e) => e.preventDefault()}>
      <label>
        <span>
          Title <span className="req">*</span>
        </span>
        <input value={slide.title} placeholder="Your top 5 posts" onChange={(e) => onChange({ title: e.target.value })} />
      </label>
      <div className="row">
        <label>
          Layout
          <select value={slide.layout} onChange={(e) => onChange({ layout: e.target.value as RankingSlide['layout'] })}>
            {Object.entries(LAYOUTS).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Reveal order
          <select value={slide.order} onChange={(e) => onChange({ order: e.target.value as RankingSlide['order'] })}>
            <option value="topDown">Top-down (#1 first)</option>
            <option value="countdown">Countdown (ends on #1)</option>
          </select>
        </label>
      </div>
      <label>
        Value format
        <select value={slide.format} onChange={(e) => onChange({ format: e.target.value as ValueFormat })}>
          {ValueFormat.options.map((f) => (
            <option key={f} value={f}>
              {FORMAT_LABELS[f]}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="items">
        <legend>
          Items, #1 first <span className="req">*</span>{' '}
          <small>
            ({RANKING_MIN_ITEMS} to {RANKING_MAX_ITEMS})
          </small>
        </legend>
        <ol>
          {items.map((item, i) => (
            <li key={item.id} className="item">
              <span className="rank" aria-hidden="true">
                {i + 1}
              </span>
              <input
                aria-label={`Label of item ${i + 1}`}
                placeholder="Label"
                value={item.label}
                onChange={(e) => updateItem(i, { label: e.target.value })}
              />
              <input
                aria-label={`Value of item ${i + 1}`}
                placeholder="Value"
                type="number"
                inputMode="decimal"
                value={item.value ?? ''}
                onChange={(e) => updateItem(i, { value: Number.isNaN(e.target.valueAsNumber) ? null : e.target.valueAsNumber })}
              />
              <div className="item-actions">
                <button type="button" onClick={() => moveItem(i, i - 1)} disabled={i === 0} aria-label={`Move item ${i + 1} up`}>
                  ▲
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(i, i + 1)}
                  disabled={i === items.length - 1}
                  aria-label={`Move item ${i + 1} down`}
                >
                  ▼
                </button>
                <button
                  type="button"
                  onClick={() => setItems(items.filter((_, j) => j !== i))}
                  disabled={items.length <= RANKING_MIN_ITEMS}
                  aria-label={`Remove item ${i + 1}`}
                >
                  ✕
                </button>
              </div>
              <ImagePicker assetId={item.imageId} label={`Image for item ${i + 1}`} onChange={(imageId) => updateItem(i, { imageId })} />
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => setItems([...items, newRankingItem()])} disabled={items.length >= RANKING_MAX_ITEMS}>
          Add item
        </button>
      </fieldset>

      <label>
        Duration: {slide.duration} s{total > slide.duration && <small> (stretched to {total.toFixed(1)} s to reveal every item)</small>}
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
