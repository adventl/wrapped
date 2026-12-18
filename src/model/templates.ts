import {
  SIZES,
  SLIDE_MAX_SECONDS,
  type Background,
  type ChartElement,
  type Element,
  type IconElement,
  type ImageElement,
  type SizeId,
  type Slide,
  type TextElement,
} from './schema'
import { safeArea } from '../render/context'

export function newId(): string {
  return crypto.randomUUID()
}

/** What a new element of any type starts with: centred, on for the whole card, upright, opaque, no keyframes. */
function placedDefaults() {
  return { id: newId(), x: 0.5, y: 0.5, start: 0, end: SLIDE_MAX_SECONDS, rotation: 0, opacity: 1, keyframes: {} }
}

/** A Text element with the usual settings, centred on the card. */
export function textElement(fields: Partial<TextElement> = {}): TextElement {
  return {
    ...placedDefaults(),
    type: 'text',
    text: 'Text',
    size: 72,
    font: 'figtree',
    bold: true,
    color: '#ffffff',
    align: 'center',
    animation: 'rise',
    ...fields,
  }
}

/** An empty single image box, centred, half the card wide. Its grid, carousel and slide settings start at their usual values. */
export function imageElement(fields: Partial<ImageElement> = {}): ImageElement {
  return {
    ...placedDefaults(),
    type: 'image',
    layout: 'single',
    assetIds: [],
    width: 0.5,
    shape: 'original',
    radius: 24,
    columns: 3,
    gap: 16,
    entrance: 'pop',
    speed: 'normal',
    stopOn: null,
    ...fields,
  }
}

/** A white star icon, centred. */
export function iconElement(fields: Partial<IconElement> = {}): IconElement {
  return { ...placedDefaults(), type: 'icon', source: 'tabler', icon: 'star', size: 160, color: '#ffffff', ...fields }
}

/** A bar chart of four sample months. */
export function chartElement(fields: Partial<ChartElement> = {}): ChartElement {
  const points = [
    { label: 'Jan', value: 120 },
    { label: 'Feb', value: 180 },
    { label: 'Mar', value: 150 },
    { label: 'Apr', value: 260 },
  ]
  return { ...placedDefaults(), type: 'chart', style: 'bar', points, width: 0.9, height: 500, color: '#ffffff', labelColor: '#ffffff', track: '#ffffff40', ...fields }
}

/** A new element of each type, as the "Add" menu creates it. */
export const NEW_ELEMENT: Record<Element['type'], () => Element> = {
  text: () => textElement(),
  image: () => imageElement(),
  icon: () => iconElement(),
  chart: () => chartElement(),
}

/** Line height used to lay templates out; the renderer uses the same one. */
export const LINE_HEIGHT = 1.15

/**
 * Stacks texts top to bottom, centred as a block in the safe area of `size`,
 * with `gap` px between them. Templates are laid out for the story's current size.
 */
function stacked(size: SizeId, texts: (Partial<TextElement> & { size: number; lines?: number })[], gap: number): TextElement[] {
  const safe = safeArea(size)
  const areaH = SIZES[size].height - safe.top - safe.bottom
  const heights = texts.map((t) => t.size * LINE_HEIGHT * (t.lines ?? 1))
  const blockH = heights.reduce((a, b) => a + b, 0) + gap * (texts.length - 1)
  let y = (areaH - blockH) / 2
  return texts.map(({ lines: _lines, ...t }, i) => {
    const el = textElement({ ...t, y: (y + heights[i] / 2) / areaH })
    y += heights[i] + gap
    return el
  })
}

export interface MetricContent {
  label: string
  value: string
  name: string
  text: string
}

/** A linear gradient with its colours spread evenly, at normal speeds, with no photo, pattern or effects. */
export function gradient(colors: string[], angle: number): Background {
  return {
    kind: 'linear',
    colors: colors.map((color, i) => ({ color, at: colors.length > 1 ? i / (colors.length - 1) : 0 })),
    angle,
    turn: 'normal',
    breathe: 'normal',
    photo: null,
    dim: 0.3,
    pattern: { kind: 'none', seed: 1, speed: 'normal', opacity: 1 },
    effects: [],
  }
}

// The looks templates start from, from the former themes.
const BOLD = gradient(['#ff3d77', '#7a1fff'], 155)
const SUNSET = gradient(['#ffb35c', '#f24e8a', '#9f34c9', '#4d3fd4'], 200)
const DARK = gradient(['#101014'], 180)
const ACCENT = '#fff35c'
const MUTED = '#ffffffd1'

/** A big number with a kicker above it, its name below, and a line of text. */
export function metricCard(size: SizeId, c: MetricContent): Slide {
  const left = { x: 0, align: 'left' as const }
  return {
    id: newId(),
    duration: 4,
    background: BOLD,
    elements: stacked(
      size,
      [
        { ...left, text: c.label.toUpperCase(), size: 40, font: 'inter' as const, color: ACCENT, start: 0.1 },
        { ...left, text: c.value, size: 260, font: 'archivo' as const, start: 0.25, animation: 'countUp' as const },
        { ...left, text: c.name, size: 72, start: 0.35 },
        { ...left, text: c.text, size: 44, bold: false, color: MUTED, start: 1.5, lines: 2 },
      ].filter((t) => t.text),
      24,
    ),
  }
}

/** A title, then one row per item (label left, value right), revealed from last place to #1. */
export function rankingCard(size: SizeId, title: string, items: [label: string, value: string][]): Slide {
  const rows = items.flatMap(([label, value], i) => {
    const start = 0.5 + (items.length - 1 - i) * 0.5
    const color = i === 0 ? '#fff1a8' : '#ffffff'
    return [
      // Side by side, so each can still be picked and dragged on the preview.
      { text: `${i + 1}  ${label}`, x: 0, align: 'left' as const, size: 56, color, start },
      { text: value, x: 1, align: 'right' as const, size: 56, bold: false, color, start },
    ]
  })
  // Lay out the title and one entry per row, then give each row's value the label's height.
  const laid = stacked(size, [{ text: title, size: 80, start: 0.1 }, ...rows.filter((_, i) => i % 2 === 0)], 32)
  const [titleEl, ...labels] = laid
  const elements = [titleEl, ...labels.flatMap((label, i) => [label, textElement({ ...rows[i * 2 + 1], y: label.y })])]
  return { id: newId(), duration: 5, background: SUNSET, elements }
}

/** The cards a user can add: each brings its layout and its look. */
export const TEMPLATES = {
  blank: { label: 'Blank card', create: (_size: SizeId): Slide => ({ id: newId(), duration: 4, background: DARK, elements: [] }) },
  metric: {
    label: 'Metric',
    create: (size: SizeId) => metricCard(size, { label: 'Your year in views', value: '1.2M', name: 'Total views', text: 'Your posts were seen more than ever this year.' }),
  },
  ranking: {
    label: 'Ranking',
    create: (size: SizeId) => rankingCard(size, 'Your top hashtags', [['#travel', '412'], ['#coffee', '287'], ['#sunset', '230']]),
  },
}

export type TemplateId = keyof typeof TEMPLATES
