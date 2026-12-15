import type { MetricSlide } from '../model/schema'
import { formatValue } from '../model/format'
import { drawEntering, entranceTween, pausedTimeline } from '../render/anim'
import { countEase, easings } from '../render/easing'
import { drawPlaced } from '../render/context'
import { drawCover, drawImageBox } from '../render/image'
import { font, linesWidth, wrapText } from '../render/text'
import type { SlideTypeModule } from './types'

const PLACEHOLDER_VALUE = '—'
const PLACEHOLDER_NAME = 'Metric name'

// Animation timings, in seconds from the start of the slide.
const LABEL_IN = 0.1
const VALUE_IN = 0.25
const FADE = 0.4
/** The background photo zooms in by this much over BG_ZOOM_SECONDS. */
const BG_ZOOM = 0.08
const BG_ZOOM_SECONDS = 5

// Draggable elements: card (photo), label, value, name, text.

export const metricSlide: SlideTypeModule<MetricSlide> = {
  type: 'metric',
  label: 'Metric',

  create: (id) => ({
    id,
    type: 'metric',
    duration: 4,
    value: null,
    format: 'plain',
    metricName: '',
    text: '',
    prefix: '',
    suffix: '',
    label: '',
    image: null,
    offsets: {},
  }),

  assets: (s) => (s.image ? [s.image.assetId] : []),

  missingFields: (s) => [
    ...(s.value === null ? ['Value'] : []),
    ...(s.metricName.trim() === '' ? ['Metric name'] : []),
  ],

  draw(ctx, s, t, rc) {
    const { theme, safe, width: W, height: H } = rc
    const { type, colors, motion } = theme
    const maxW = W - safe.left - safe.right
    const x = safe.left
    // Multiply with any alpha the caller set (for example during a cross-fade).
    const baseAlpha = ctx.globalAlpha
    const img = s.image ? rc.images[s.image.assetId] : undefined

    // Each value goes 0 → 1 as its element animates in (entrances may overshoot 1).
    const a = { bgFade: 0, bgZoom: 0, count: 0 }
    const card = { k: 0 }
    const label = { k: 0 }
    const value = { k: 0 }
    const name = { k: 0 }
    const text = { k: 0 }
    const enter = motion.entrance
    pausedTimeline(easings[motion.easing])
      .add(a, { bgFade: [0, 1], duration: 0.6, ease: 'linear' }, 0)
      .add(a, { bgZoom: [0, 1], duration: BG_ZOOM_SECONDS, ease: 'linear' }, 0)
      .add(card, entranceTween(enter, 0.6), 0)
      .add(label, entranceTween(enter, FADE), LABEL_IN)
      .add(value, entranceTween(enter, FADE * 1.5), VALUE_IN)
      .add(a, { count: [0, 1], duration: motion.countUpSeconds, ease: countEase }, VALUE_IN)
      .add(name, entranceTween(enter, FADE), VALUE_IN + 0.1)
      .add(text, entranceTween(enter, 0.5), VALUE_IN + motion.countUpSeconds)
      .seek(t)

    // Background photo: fades in and slowly zooms, under the theme's overlay for contrast.
    if (s.image?.placement === 'background' && img) {
      ctx.globalAlpha = baseAlpha * a.bgFade
      drawCover(ctx, img, 0, 0, W, H, 1 + BG_ZOOM * a.bgZoom)
      ctx.fillStyle = colors.overlay
      ctx.fillRect(0, 0, W, H)
      ctx.globalAlpha = baseAlpha
    }

    // Fonts. The value's size is fitted to its final text so it doesn't jump during the count-up.
    const labelFont = font(type.bodyStrongWeight, type.scale.label, type.bodyFamily)
    const nameFont = font(type.bodyStrongWeight, type.scale.name, type.bodyFamily)
    const textFont = font(type.bodyWeight, type.scale.text, type.bodyFamily)

    const hasValue = s.value !== null
    const finalValue = hasValue ? s.prefix + formatValue(s.value!, s.format) + s.suffix : PLACEHOLDER_VALUE
    let valueSize = type.scale.value
    ctx.font = font(type.displayWeight, valueSize, type.displayFamily)
    const finalWidth = ctx.measureText(finalValue).width
    if (finalWidth > maxW) valueSize *= maxW / finalWidth
    const valueFont = font(type.displayWeight, valueSize, type.displayFamily)

    const labelText = type.labelUppercase ? s.label.toUpperCase() : s.label
    ctx.font = nameFont
    const nameLines = wrapText(ctx, s.metricName || PLACEHOLDER_NAME, maxW, 2)
    ctx.font = textFont
    const textLines = s.text ? wrapText(ctx, s.text, maxW, 3) : []

    // Vertical layout: one block centred in the safe area.
    const labelH = s.label ? type.scale.label * 1.6 : 0
    const valueH = valueSize * 1.05
    const nameLineH = type.scale.name * 1.15
    const textLineH = type.scale.text * 1.4
    const gap = type.scale.text * 0.8
    // Card photo: a rounded square at the top of the block.
    const cardSize = s.image?.placement === 'card' ? Math.min(maxW * 0.5, (H - safe.top - safe.bottom) * 0.28) : 0
    const cardH = cardSize ? cardSize + gap * 1.5 : 0
    const blockH = cardH + labelH + valueH + nameLines.length * nameLineH + (textLines.length ? gap + textLines.length * textLineH : 0)
    let y = safe.top + (H - safe.top - safe.bottom - blockH) / 2

    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'

    if (cardSize) {
      drawPlaced(ctx, rc, 'card', { x, y, w: cardSize, h: cardSize }, () =>
        drawEntering(ctx, enter, card.k, x + cardSize / 2, y + cardSize / 2, () =>
          drawImageBox(ctx, img, x, y, cardSize, cardSize, cardSize * 0.08, colors.placeholder),
        ),
      )
      y += cardH
    }

    if (s.label) {
      ctx.font = labelFont
      ctx.fillStyle = colors.accent
      drawPlaced(ctx, rc, 'label', { x, y, w: ctx.measureText(labelText).width, h: labelH }, () =>
        drawEntering(ctx, enter, label.k, x, y + labelH / 2, () => ctx.fillText(labelText, x, y)),
      )
      y += labelH
    }

    // Value: counts up from 0 while it enters.
    ctx.font = valueFont
    ctx.fillStyle = hasValue ? colors.text : colors.placeholder
    const shown = hasValue ? s.prefix + formatValue(s.value! * a.count, s.format, s.value!) + s.suffix : PLACEHOLDER_VALUE
    drawPlaced(ctx, rc, 'value', { x, y, w: Math.min(finalWidth, maxW), h: valueH }, () =>
      drawEntering(ctx, enter, value.k, x, y + valueH / 2, () => ctx.fillText(shown, x, y)),
    )
    y += valueH

    // Metric name: enters just after the value.
    ctx.font = nameFont
    ctx.fillStyle = s.metricName ? colors.text : colors.placeholder
    const nameBox = { x, y, w: linesWidth(ctx, nameLines), h: nameLines.length * nameLineH }
    drawPlaced(ctx, rc, 'name', nameBox, () =>
      drawEntering(ctx, enter, name.k, x, y + nameBox.h / 2, () => {
        nameLines.forEach((line, i) => ctx.fillText(line, x, y + i * nameLineH))
      }),
    )
    y += nameLines.length * nameLineH

    // Supporting text: enters once the count-up has finished.
    if (textLines.length) {
      y += gap
      ctx.font = textFont
      ctx.fillStyle = colors.muted
      const textBox = { x, y, w: linesWidth(ctx, textLines), h: textLines.length * textLineH }
      drawPlaced(ctx, rc, 'text', textBox, () =>
        drawEntering(ctx, enter, text.k, x, y + textBox.h / 2, () => {
          textLines.forEach((line, i) => ctx.fillText(line, x, y + i * textLineH))
        }),
      )
    }
    ctx.globalAlpha = baseAlpha
  },
}
