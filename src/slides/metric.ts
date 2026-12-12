import type { MetricSlide } from '../model/schema'
import { formatValue } from '../model/format'
import { easings, progress } from '../render/easing'
import { font, wrapText } from '../render/text'
import type { SlideTypeModule } from './types'

const PLACEHOLDER_VALUE = '—'
const PLACEHOLDER_NAME = 'Metric name'

// Animation timings, in seconds from the start of the slide.
const LABEL_IN = 0.1
const VALUE_IN = 0.25
const FADE = 0.4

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
  }),

  missingFields: (s) => [
    ...(s.value === null ? ['Value'] : []),
    ...(s.metricName.trim() === '' ? ['Metric name'] : []),
  ],

  draw(ctx, s, t, rc) {
    const { theme, safe, width: W, height: H } = rc
    const { type, colors, motion } = theme
    const ease = easings[motion.easing]
    const maxW = W - safe.left - safe.right
    const x = safe.left
    // Multiply with any alpha the caller set (for example during a cross-fade).
    const baseAlpha = ctx.globalAlpha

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
    const blockH = labelH + valueH + nameLines.length * nameLineH + (textLines.length ? gap + textLines.length * textLineH : 0)
    let y = safe.top + (H - safe.top - safe.bottom - blockH) / 2

    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'

    // Label: fades and rises in.
    if (s.label) {
      const k = ease(progress(t, LABEL_IN, FADE))
      ctx.globalAlpha = baseAlpha * k
      ctx.font = labelFont
      ctx.fillStyle = colors.accent
      ctx.fillText(labelText, x, y + (1 - k) * 30)
      y += labelH
    }

    // Value: counts up from 0.
    const countK = ease(progress(t, VALUE_IN, motion.countUpSeconds))
    ctx.globalAlpha = baseAlpha * progress(t, VALUE_IN, FADE)
    ctx.font = valueFont
    ctx.fillStyle = hasValue ? colors.text : colors.placeholder
    const shown = hasValue ? s.prefix + formatValue(s.value! * countK, s.format, s.value!) + s.suffix : PLACEHOLDER_VALUE
    ctx.fillText(shown, x, y)
    y += valueH

    // Metric name: fades in with the value.
    ctx.globalAlpha = baseAlpha * ease(progress(t, VALUE_IN + 0.1, FADE))
    ctx.font = nameFont
    ctx.fillStyle = s.metricName ? colors.text : colors.placeholder
    for (const line of nameLines) {
      ctx.fillText(line, x, y)
      y += nameLineH
    }

    // Supporting text: slides in from the left once the count-up has finished.
    if (textLines.length) {
      y += gap
      const k = ease(progress(t, VALUE_IN + motion.countUpSeconds, 0.5))
      ctx.globalAlpha = baseAlpha * k
      ctx.font = textFont
      ctx.fillStyle = colors.muted
      for (const line of textLines) {
        ctx.fillText(line, x - (1 - k) * 60, y)
        y += textLineH
      }
    }
    ctx.globalAlpha = baseAlpha
  },
}
