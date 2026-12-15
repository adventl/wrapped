import { formatValue } from '../model/format'
import type { RankingItem, RankingSlide } from '../model/schema'
import { drawPlaced, type RenderContext } from '../render/context'
import { drawEntering, entranceTween, pausedTimeline } from '../render/anim'
import { countEase, easings } from '../render/easing'
import { drawImageBox, roundedRect } from '../render/image'
import { font, linesWidth, wrapText } from '../render/text'
import type { Ctx, SlideTypeModule } from './types'

// Reveal timing, in seconds from the start of the slide.
const TITLE_IN = 0.1
const FIRST_ITEM_AT = 0.6
const ITEM_STEP = 0.4
const ITEM_FADE = 0.35
/** Time the full ranking stays on screen after the last item appears. */
const HOLD = 1.5
const MAX_DURATION = 8

/** Long enough to reveal every item and hold, but never shorter than the slide's own duration or over 8 s. */
export function rankingDuration(s: RankingSlide): number {
  const needed = FIRST_ITEM_AT + s.items.length * ITEM_STEP + HOLD
  return Math.min(MAX_DURATION, Math.max(s.duration, needed))
}

/** When the item at `rank` (0 = #1) starts to appear. */
export function revealAt(s: RankingSlide, rank: number): number {
  const step = s.order === 'topDown' ? rank : s.items.length - 1 - rank
  return FIRST_ITEM_AT + step * ITEM_STEP
}

// Draggable elements: title, and each item as `item:<item id>` (its whole row or cell).
function itemKey(item: RankingItem): string {
  return `item:${item.id}`
}

const PLACEHOLDER_TITLE = 'Ranking title'
const PLACEHOLDER_LABEL = 'Item'

interface Area {
  x: number
  y: number
  w: number
  h: number
}

interface ItemStyle {
  ctx: Ctx
  rc: RenderContext
  s: RankingSlide
  /** Colour of #1. */
  first: string
  /** Per item, by rank: how far it has entered (0 → 1, may overshoot), and how far its value and bar have grown. */
  reveal: { k: number; grow: number }[]
}

function oneLine(ctx: Ctx, text: string, maxW: number): string {
  return wrapText(ctx, text, maxW, 1)[0] ?? ''
}

/** List and bar layouts show a thumbnail per item when any item has an image, so rows stay aligned. */
function showsThumbs(s: RankingSlide): boolean {
  return s.items.some((i) => i.imageId !== null)
}

function valueText(s: RankingSlide, item: RankingItem, k = 1): string {
  return item.value === null ? '—' : formatValue(item.value * k, s.format, item.value)
}

function drawList(st: ItemStyle, area: Area): void {
  const { ctx, rc, s, first, reveal } = st
  const { type, colors } = rc.theme
  const n = s.items.length
  const rowH = Math.min(area.h / n, type.scale.name * 1.6)
  const size = Math.min(type.scale.name * 0.8, rowH * 0.5)
  const rankW = size * 1.7
  const thumb = showsThumbs(s) ? rowH * 0.78 : 0
  const thumbW = thumb ? thumb + size * 0.4 : 0
  let y = area.y + (area.h - rowH * n) / 2

  ctx.textBaseline = 'middle'
  s.items.forEach((item, rank) => {
    const cy = y + rowH / 2
    const isFirst = rank === 0
    drawPlaced(ctx, rc, itemKey(item), { x: area.x, y, w: area.w, h: rowH }, () =>
      drawEntering(ctx, rc.theme.motion.entrance, reveal[rank].k, area.x, cy, () => {
        ctx.font = font(type.displayWeight, size, type.displayFamily)
        ctx.fillStyle = isFirst ? first : colors.muted
        ctx.fillText(String(rank + 1), area.x, cy)

        ctx.font = font(type.bodyWeight, size * 0.8, type.bodyFamily)
        const value = item.value === null && s.layout === 'list' ? '' : valueText(s, item)
        const valueW = value ? ctx.measureText(value).width + size * 0.5 : 0
        ctx.textAlign = 'right'
        ctx.fillStyle = colors.muted
        if (value) ctx.fillText(value, area.x + area.w, cy)
        ctx.textAlign = 'left'

        if (thumb) {
          const img = item.imageId ? rc.images[item.imageId] : undefined
          drawImageBox(ctx, img, area.x + rankW, cy - thumb / 2, thumb, thumb, thumb * 0.12, colors.placeholder)
        }

        ctx.font = font(type.bodyStrongWeight, size, type.bodyFamily)
        ctx.fillStyle = item.label ? (isFirst ? first : colors.text) : colors.placeholder
        const labelX = area.x + rankW + thumbW
        ctx.fillText(oneLine(ctx, item.label || PLACEHOLDER_LABEL, area.w - rankW - thumbW - valueW), labelX, cy)
      }),
    )
    y += rowH
  })
}

function drawBars(st: ItemStyle, area: Area): void {
  const { ctx, rc, s, first, reveal } = st
  const { type, colors } = rc.theme
  const n = s.items.length
  const rowH = Math.min(area.h / n, type.scale.name * 2)
  const size = Math.min(type.scale.text, rowH * 0.3)
  const barH = rowH * 0.34
  // The thumbnail spans the label line and the bar.
  const thumb = showsThumbs(s) ? size * 1.35 + barH : 0
  const x = area.x + (thumb ? thumb + size * 0.5 : 0)
  const w = area.x + area.w - x
  const max = Math.max(0, ...s.items.map((i) => i.value ?? 0))
  let y = area.y + (area.h - rowH * n) / 2

  ctx.textBaseline = 'top'
  s.items.forEach((item, rank) => {
    // The value counts up and the bar grows with it.
    const { k, grow } = reveal[rank]
    const isFirst = rank === 0
    drawPlaced(ctx, rc, itemKey(item), { x: area.x, y, w: area.w, h: rowH }, () =>
      drawEntering(ctx, rc.theme.motion.entrance, k, area.x, y + rowH / 2, () => {
        ctx.font = font(type.bodyWeight, size, type.bodyFamily)
        const value = valueText(s, item, grow)
        ctx.textAlign = 'right'
        ctx.fillStyle = colors.muted
        ctx.fillText(value, area.x + area.w, y)
        const valueW = ctx.measureText(valueText(s, item)).width + size

        ctx.textAlign = 'left'
        ctx.font = font(type.bodyStrongWeight, size, type.bodyFamily)
        ctx.fillStyle = item.label ? colors.text : colors.placeholder
        if (thumb) {
          const img = item.imageId ? rc.images[item.imageId] : undefined
          drawImageBox(ctx, img, area.x, y, thumb, thumb, thumb * 0.12, colors.placeholder)
        }
        ctx.fillText(oneLine(ctx, `${rank + 1}. ${item.label || PLACEHOLDER_LABEL}`, w - valueW), x, y)

        const barY = y + size * 1.35
        const full = max > 0 && item.value !== null ? (item.value / max) * w : 0
        ctx.fillStyle = colors.placeholder
        roundedRect(ctx, x, barY, w, barH, barH / 2)
        const alpha = ctx.globalAlpha
        ctx.globalAlpha = alpha * 0.35
        ctx.fill()
        ctx.globalAlpha = alpha
        if (full > 0) {
          ctx.fillStyle = isFirst ? first : colors.text
          roundedRect(ctx, x, barY, Math.max(barH, full * grow), barH, barH / 2)
          ctx.fill()
        }
      }),
    )
    y += rowH
  })
}

/** The number of columns that gives the biggest square cells in the area. */
function gridColumns(n: number, area: Area, labelH: number, gap: number): { cols: number; cell: number } {
  let best = { cols: 1, cell: 0 }
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols)
    const cell = Math.min((area.w - (cols - 1) * gap) / cols, (area.h - rows * labelH - (rows - 1) * gap) / rows)
    if (cell > best.cell) best = { cols, cell }
  }
  return best
}

function drawGrid(st: ItemStyle, area: Area): void {
  const { ctx, rc, s, first, reveal } = st
  const { type, colors } = rc.theme
  const n = s.items.length
  const gap = area.w * 0.04
  const labelSize = type.scale.text * 0.8
  const labelH = labelSize * 1.7
  const { cols, cell } = gridColumns(n, area, labelH, gap)
  const rows = Math.ceil(n / cols)
  const gridW = cols * cell + (cols - 1) * gap
  const gridH = rows * (cell + labelH) + (rows - 1) * gap
  const x0 = area.x + (area.w - gridW) / 2
  const y0 = area.y + (area.h - gridH) / 2
  const badge = Math.max(cell * 0.22, labelSize * 1.3)

  s.items.forEach((item, rank) => {
    const isFirst = rank === 0
    const x = x0 + (rank % cols) * (cell + gap)
    const y = y0 + Math.floor(rank / cols) * (cell + labelH + gap)
    drawPlaced(ctx, rc, itemKey(item), { x, y, w: cell, h: cell + labelH }, () =>
      drawEntering(ctx, rc.theme.motion.entrance, reveal[rank].k, x + cell / 2, y + cell / 2, () => {
        const img = item.imageId ? rc.images[item.imageId] : undefined
        drawImageBox(ctx, img, x, y, cell, cell, cell * 0.08, colors.placeholder)
        if (isFirst) {
          ctx.strokeStyle = first
          ctx.lineWidth = Math.max(4, cell * 0.025)
          roundedRect(ctx, x, y, cell, cell, cell * 0.08)
          ctx.stroke()
        }

        // Rank badge in the top-left corner.
        ctx.fillStyle = isFirst ? first : 'rgba(0,0,0,0.6)'
        ctx.beginPath()
        ctx.arc(x + badge * 0.7, y + badge * 0.7, badge / 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.font = font(type.bodyStrongWeight, badge * 0.55, type.bodyFamily)
        ctx.fillStyle = isFirst ? 'rgba(0,0,0,0.85)' : '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(rank + 1), x + badge * 0.7, y + badge * 0.72)

        ctx.font = font(type.bodyStrongWeight, labelSize, type.bodyFamily)
        ctx.fillStyle = item.label ? colors.text : colors.placeholder
        ctx.textBaseline = 'top'
        ctx.fillText(oneLine(ctx, item.label || PLACEHOLDER_LABEL, cell), x + cell / 2, y + cell + labelSize * 0.4)
        ctx.textAlign = 'left'
      }),
    )
  })
}

export function newRankingItem(): RankingItem {
  return { id: crypto.randomUUID(), label: '', value: null, imageId: null }
}

export const rankingSlide: SlideTypeModule<RankingSlide> = {
  type: 'ranking',
  label: 'Ranking',

  create: (id) => ({
    id,
    type: 'ranking',
    duration: 4,
    title: '',
    items: [newRankingItem(), newRankingItem(), newRankingItem()],
    order: 'topDown',
    layout: 'list',
    format: 'plain',
    offsets: {},
  }),

  duration: rankingDuration,

  assets: (s) => s.items.flatMap((i) => (i.imageId ? [i.imageId] : [])),

  missingFields: (s) => [
    ...(s.title.trim() === '' ? ['Title'] : []),
    ...(s.items.some((i) => i.label.trim() === '') ? ['Item labels'] : []),
    ...(s.layout === 'bars' && s.items.some((i) => i.value === null) ? ['Values (needed for a bar chart)'] : []),
    ...(s.layout === 'grid' && s.items.some((i) => i.imageId === null) ? ['Images (needed for an image grid)'] : []),
  ],

  draw(ctx, s, t, rc) {
    const { theme, safe, width: W, height: H } = rc
    const { type, colors } = theme
    const maxW = W - safe.left - safe.right

    // The title, then each item in reveal order; every value goes 0 → 1.
    const title = { k: 0 }
    const reveal = s.items.map(() => ({ k: 0, grow: 0 }))
    const enter = theme.motion.entrance
    const tl = pausedTimeline(easings[theme.motion.easing]).add(title, entranceTween(enter, 0.4), TITLE_IN)
    reveal.forEach((item, rank) => {
      const at = revealAt(s, rank)
      tl.add(item, entranceTween(enter, ITEM_FADE), at)
      tl.add(item, { grow: [0, 1], duration: ITEM_FADE * 2.5, ease: countEase }, at)
    })
    tl.seek(t)

    // Title at the top of the safe area.
    const titleSize = type.scale.name
    ctx.font = font(type.bodyStrongWeight, titleSize, type.bodyFamily)
    const titleLines = wrapText(ctx, s.title || PLACEHOLDER_TITLE, maxW, 2)
    ctx.fillStyle = s.title ? colors.text : colors.placeholder
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    const titleH = titleLines.length * titleSize * 1.15
    drawPlaced(ctx, rc, 'title', { x: safe.left, y: safe.top, w: linesWidth(ctx, titleLines), h: titleH }, () =>
      drawEntering(ctx, enter, title.k, safe.left, safe.top + titleH / 2, () => {
        titleLines.forEach((line, i) => ctx.fillText(line, safe.left, safe.top + i * titleSize * 1.15))
      }),
    )

    const top = safe.top + titleH + titleSize * 0.6
    const area = { x: safe.left, y: top, w: maxW, h: H - safe.bottom - top }
    const style: ItemStyle = { ctx, rc, s, first: theme.overrides.ranking?.firstAccent ?? colors.accent, reveal }
    if (s.layout === 'bars') drawBars(style, area)
    else if (s.layout === 'grid') drawGrid(style, area)
    else drawList(style, area)
  },
}
