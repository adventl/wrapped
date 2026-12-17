import { eases } from 'animejs'
import type { TextElement } from '../model/schema'
import type { Ctx } from './context'
import { clamp01, countEase } from './easing'
import { wrapText } from './text'

/** Where a Text element's lines go: the box's top-left corner, its width, and the line height. */
export interface TextBox {
  left: number
  top: number
  w: number
  lineH: number
}

/** A small deterministic hash to 0..1, so "random" motion is the same in every frame and export. */
function rand(i: number, seed: number): number {
  let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(seed, 0xc2b2ae35)
  x ^= x >>> 15
  x = Math.imul(x, 0x2c1b3c6d)
  x ^= x >>> 12
  return (x >>> 0) / 4294967296
}

/** Progress 0..1 of piece `i` of a staggered animation: each starts `step` s after the one before. */
function staggered(t: number, i: number, step: number, duration: number): number {
  return clamp01((t - i * step) / duration)
}

const outBack = eases.outBack(2)

/** Seconds a count-up takes. */
const COUNT_SECONDS = 1.5

/**
 * The text with its first number counted `p` of the way up from 0, keeping its
 * decimals and thousands commas, so "+3,870" goes "+0", "+1,204"... "+3,870".
 */
export function countUpText(text: string, p: number): string {
  const match = /\d[\d,]*(\.\d+)?/.exec(text)
  if (!match) return text
  const target = parseFloat(match[0].replaceAll(',', ''))
  const decimals = match[1] ? match[1].length - 1 : 0
  let shown = (target * p).toFixed(decimals)
  if (match[0].includes(',')) shown = Number(shown).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return text.slice(0, match.index) + shown + text.slice(match.index + match[0].length)
}

/** Letters a scramble cycles through before settling. */
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*'

/**
 * Draws a Text element's lines at `t` seconds after it starts entering
 * (negative = not yet). The canvas font and fill are already set.
 */
export function drawAnimatedText(ctx: Ctx, el: TextElement, lines: string[], box: TextBox, t: number, wrapWidth: number): void {
  const { left, top, w, lineH } = box
  /** Where a line starts, for its alignment in the box. */
  const lineX = (line: string) => {
    const lw = ctx.measureText(line).width
    return el.align === 'left' ? left : el.align === 'center' ? left + (w - lw) / 2 : left + w - lw
  }
  ctx.textAlign = 'left'

  if (el.animation === 'rise') {
    lines.forEach((line, i) => ctx.fillText(line, lineX(line), top + i * lineH))
    return
  }
  if (el.animation === 'countUp') {
    // Laid out like the final text, so it doesn't jump as the digits change.
    const shown = wrapText(ctx, countUpText(el.text, countEase(clamp01(t / COUNT_SECONDS))), wrapWidth)
    if (t >= 0) shown.forEach((line, i) => ctx.fillText(line, lineX(line), top + i * lineH))
    return
  }
  if (el.animation === 'beads') {
    drawBeads(ctx, el, lines, box, t)
    return
  }

  // The rest animate letters or words one after another, across all lines.
  const byWord = el.animation === 'riseWords'
  let n = 0
  lines.forEach((line, row) => {
    const x0 = lineX(line)
    const y = top + row * lineH
    const pieces = byWord ? [...line.matchAll(/\S+/g)] : [...line].map((c, i) => ({ 0: c, index: i }))
    for (const piece of pieces) {
      const text = piece[0]
      const x = x0 + ctx.measureText(line.slice(0, piece.index)).width
      const i = n++
      if (text === ' ') continue
      drawPiece(ctx, el, text, x, y, i, t)
    }
  })
}

function drawPiece(ctx: Ctx, el: TextElement, text: string, x: number, y: number, i: number, t: number): void {
  const alpha = ctx.globalAlpha
  switch (el.animation) {
    case 'fadeLetters': {
      const p = staggered(t, i, 0.035, 0.4)
      if (p <= 0) return
      ctx.globalAlpha = alpha * eases.outQuad(p)
      ctx.fillText(text, x, y)
      break
    }
    case 'riseWords': {
      const p = staggered(t, i, 0.08, 0.5)
      if (p <= 0) return
      ctx.globalAlpha = alpha * p
      ctx.fillText(text, x, y + (1 - eases.outQuart(p)) * el.size * 0.5)
      break
    }
    case 'popLetters': {
      const p = staggered(t, i, 0.035, 0.45)
      if (p <= 0) return
      const s = outBack(p)
      const cw = ctx.measureText(text).width
      ctx.save()
      ctx.globalAlpha = alpha * clamp01(p * 2)
      ctx.translate(x + cw / 2, y + el.size / 2)
      ctx.scale(s, s)
      ctx.fillText(text, -cw / 2, -el.size / 2)
      ctx.restore()
      break
    }
    case 'typewriter':
      if (t >= i * 0.06) ctx.fillText(text, x, y)
      break
    case 'scramble': {
      if (t < 0) return
      // Each letter cycles about 20 times a second, then settles in turn.
      const settled = t >= 0.3 + i * 0.04
      const shown = settled ? text : SCRAMBLE_CHARS[Math.floor(rand(i, Math.floor(t * 20)) * SCRAMBLE_CHARS.length)]
      // A random letter is squeezed into the real one's width, so it doesn't overlap its neighbours.
      const cw = ctx.measureText(text).width
      ctx.fillText(shown, x + Math.max(0, cw - ctx.measureText(shown).width) / 2, y, cw)
      break
    }
  }
  ctx.globalAlpha = alpha
}

/** Bead centres per text and layout, relative to the text box: sampling glyphs is too slow to redo each frame. */
const beadCache = new Map<string, { x: number; y: number }[]>()

/** Bead centres on a square grid (like a pegboard), wherever the grid point falls inside a letter. */
function beadPoints(ctx: Ctx, el: TextElement, lines: string[], box: TextBox, spacing: number): { x: number; y: number }[] {
  const key = [ctx.font, el.align, box.w, box.lineH, spacing, ...lines].join('\n')
  const cached = beadCache.get(key)
  if (cached) return cached
  const w = Math.max(1, Math.ceil(box.w))
  const h = Math.max(1, Math.ceil(lines.length * box.lineH))
  const mask = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!
  mask.font = ctx.font
  mask.textBaseline = 'top'
  mask.textAlign = 'left'
  lines.forEach((line, i) => {
    const lw = mask.measureText(line).width
    const x = el.align === 'left' ? 0 : el.align === 'center' ? (w - lw) / 2 : w - lw
    mask.fillText(line, x, i * box.lineH)
  })
  const data = mask.getImageData(0, 0, w, h).data
  const points: { x: number; y: number }[] = []
  for (let y = spacing / 2; y < h; y += spacing) {
    for (let x = spacing / 2; x < w; x += spacing) {
      if (data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 128) points.push({ x, y })
    }
  }
  if (beadCache.size > 50) beadCache.clear()
  beadCache.set(key, points)
  return points
}

/** Seconds one bead takes to fall, and the spread of their start times. */
const BEAD_FALL = 1.1
const BEAD_SPREAD = 1.2

/** The text as small round beads, each falling from above the card into its place, with a little bounce. */
function drawBeads(ctx: Ctx, el: TextElement, lines: string[], box: TextBox, t: number): void {
  const spacing = Math.max(2, el.size / 14)
  const r = spacing * 0.46
  const points = beadPoints(ctx, el, lines, box, spacing)
  const alpha = ctx.globalAlpha
  points.forEach((pt, i) => {
    const p = clamp01((t - rand(i, 1) * BEAD_SPREAD) / BEAD_FALL)
    if (p <= 0) return
    const x = box.left + pt.x
    const toY = box.top + pt.y
    // Starts above the top of the card (canvas y = 0), a little higher for some beads.
    const fromY = -r - rand(i, 2) * 400
    const y = fromY + (toY - fromY) * eases.outBounce(p)
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    // The hole of a fuse bead, and a soft highlight.
    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.28)'
    ctx.beginPath()
    ctx.arc(x, y, r * 0.38, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.45)'
    ctx.beginPath()
    ctx.arc(x - r * 0.42, y - r * 0.42, r * 0.22, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  })
  ctx.globalAlpha = alpha
}
