import { FONTS } from '../model/fonts'
import { LINE_HEIGHT } from '../model/templates'
import type { ChartElement, Element, IconElement, ImageElement, Slide, TextElement } from '../model/schema'
import { drawEntering, entranceTween, pausedTimeline } from './anim'
import { safeHeight, safeWidth, type Ctx, type RenderContext } from './context'
import { SPEED } from './background'
import { clamp01, countEase, easings } from './easing'
import { animatedElement, hasKeyframes } from './keyframes'
import { iconPaths, loadIcons, usesIcons } from './icons'
import { drawImageBox, roundedRect } from './image'
import { drawAnimatedText } from './textAnimations'
import { font, wrapText } from './text'

/** Seconds an element takes to enter. */
const ENTER_SECONDS = 0.5
/** How images, icons and texts with the "rise" animation enter. */
const ENTRANCE = 'rise'
/** Fill of an image box with no image yet. */
const PLACEHOLDER = 'rgba(255,255,255,0.3)'
/** Emoji draw with the bundled Twemoji font, so they look the same on every device. */
const EMOJI_FONT = 'Twemoji'
/** Seconds a progress bar takes to fill, a chart bar to grow, and a line chart to draw. */
const FILL_SECONDS = 1
/** Seconds between one chart bar or grid photo starting to enter and the next. */
const STAGGER = 0.12
/** Values and labels of charts: Figtree Bold at this size in px. */
const CHART_LABEL = { font: 'figtree', bold: true, size: 40 } as const
/** Line width of a line chart, and the size of its dots, in px. */
const CHART_LINE = 8
/** A carousel at normal speed turns this many degrees per second. */
const CAROUSEL_TURN = 45
/** Photos of a carousel are 4:5, like Instagram's portrait posts. */
const CAROUSEL_ASPECT = 1.25
/** How many placeholders an empty carousel shows. */
const CAROUSEL_PLACEHOLDERS = 3

export function textFont(el: Pick<TextElement, 'font' | 'bold' | 'size'>): string {
  const f = FONTS[el.font]
  return font(el.bold ? f.bold : f.regular, el.size, f.family)
}

/** Draws a card's elements that are on at `t` seconds into it, in list order, as their keyframes have them at t. */
export function drawElements(ctx: Ctx, slide: Slide, t: number, rc: RenderContext): void {
  for (const base of slide.elements) {
    if (t < base.start || t > base.end) continue
    const el = animatedElement(base, t)
    if (el.type === 'text') drawText(ctx, el, t, rc)
    else if (el.type === 'image') drawImage(ctx, el, t, rc)
    else if (el.type === 'icon') drawIcon(ctx, el, t, rc)
    else drawChart(ctx, el, t, rc)
  }
}

/**
 * The anchor is kept within one card's width and height of the card, so an
 * element can wait off the card but never get lost.
 */
function clampAnchor(v: number, size: number): number {
  return Math.min(Math.max(v, -size), 2 * size)
}

/**
 * Works out where a w × h element goes, records it for the preview's hit-testing,
 * and draws it turned and faded by its rotation and opacity, entering with ENTRANCE
 * unless it animates itself or has keyframes. `draw` gets the box's top-left corner.
 * `pin` is where the anchor sits across the box: 0 = left edge, 0.5 = centre, 1 = right edge.
 */
function placed(
  ctx: Ctx,
  el: Element,
  t: number,
  rc: RenderContext,
  w: number,
  h: number,
  draw: (left: number, top: number) => void,
  animatesItself = false,
  pin = 0.5,
): void {
  const { safe, width: W, height: H } = rc
  const ax = clampAnchor(safe.left + el.x * safeWidth(rc), W)
  const ay = clampAnchor(safe.top + el.y * safeHeight(rc), H)
  const left = ax - w * pin
  const top = ay - h / 2
  rc.hits?.push({ id: el.id, x: left, y: top, w, h, anchor: { x: (ax - safe.left) / safeWidth(rc), y: (ay - safe.top) / safeHeight(rc) } })

  ctx.save()
  ctx.globalAlpha *= el.opacity
  ctx.translate(left + w / 2, ay)
  ctx.rotate((el.rotation * Math.PI) / 180)
  ctx.translate(-(left + w / 2), -ay)
  if (animatesItself || hasKeyframes(el)) {
    draw(left, top)
  } else {
    const enter = { k: 0 }
    pausedTimeline(easings.easeOutQuart).add(enter, entranceTween(ENTRANCE, ENTER_SECONDS), el.start).seek(t)
    drawEntering(ctx, ENTRANCE, enter.k, left + w / 2, ay, () => draw(left, top))
  }
  ctx.restore()
}

/** Which edge of a Text box stays on its anchor as the text grows, by alignment. */
const PIN: Record<TextElement['align'], number> = { left: 0, center: 0.5, right: 1 }

function drawText(ctx: Ctx, el: TextElement, t: number, rc: RenderContext): void {
  ctx.font = textFont(el)
  const wrapWidth = safeWidth(rc)
  const lines = wrapText(ctx, el.text || 'Text', wrapWidth)
  // The box fits the widest line, so it grows and shrinks with the text.
  const w = Math.max(...lines.map((line) => ctx.measureText(line).width))
  const lineH = el.size * LINE_HEIGHT
  ctx.save()
  ctx.textBaseline = 'top'
  ctx.fillStyle = el.color
  // An empty text shows a faint placeholder, so it can still be found and dragged.
  if (!el.text) ctx.globalAlpha *= 0.45
  // Keyframed texts still run their text animation; only the entrance is skipped (see placed).
  const animation = el.text ? el.animation : 'rise'
  placed(
    ctx,
    el,
    t,
    rc,
    w,
    lines.length * lineH,
    (left, top) => drawAnimatedText(ctx, { ...el, animation }, lines, { left, top, w, lineH }, t - el.start, wrapWidth),
    animation !== 'rise',
    PIN[el.align],
  )
  ctx.restore()
}

function drawImage(ctx: Ctx, el: ImageElement, t: number, rc: RenderContext): void {
  if (el.layout === 'grid') return drawGrid(ctx, el, t, rc)
  if (el.layout === 'carousel') return drawCarousel(ctx, el, t, rc)
  const img = el.assetIds.length ? rc.images[el.assetIds[0]] : undefined
  const w = el.width * safeWidth(rc)
  // Without an image yet, a square placeholder.
  const h = img ? (w * img.height) / img.width : w
  placed(ctx, el, t, rc, w, h, (left, top) => drawImageBox(ctx, img, left, top, w, h, el.radius, PLACEHOLDER))
}

function drawIcon(ctx: Ctx, el: IconElement, t: number, rc: RenderContext): void {
  const s = el.size
  ctx.save()
  if (el.source === 'emoji') {
    ctx.font = `${Math.round(s)}px ${EMOJI_FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    placed(ctx, el, t, rc, s, s, (left, top) => ctx.fillText(el.icon, left + s / 2, top + s / 2))
  } else {
    const icon = iconPaths(el.icon)
    // Tabler icons are 2 px lines on a 24 px grid.
    ctx.strokeStyle = el.color
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    placed(ctx, el, t, rc, s, s, (left, top) => {
      ctx.translate(left, top)
      ctx.scale(s / 24, s / 24)
      icon?.forEach((p) => ctx.stroke(p))
    })
  }
  ctx.restore()
}

/** A progress bar: fills from empty to its first point's value, as a percent, on the count-up curve, as it enters. */
function drawProgress(ctx: Ctx, el: ChartElement, t: number, rc: RenderContext): void {
  const w = el.width * safeWidth(rc)
  const h = el.height
  const value = Math.min(Math.max(el.points[0].value, 0), 100)
  const fill = (w * value * countEase(clamp01((t - el.start) / FILL_SECONDS))) / 100
  placed(
    ctx,
    el,
    t,
    rc,
    w,
    h,
    (left, top) => {
      roundedRect(ctx, left, top, w, h, h / 2)
      ctx.fillStyle = el.track
      ctx.fill()
      ctx.clip()
      ctx.fillStyle = el.color
      roundedRect(ctx, left, top, fill, h, h / 2)
      ctx.fill()
    },
    true,
  )
}

/**
 * A bar or line chart: values above the plot, labels below it, each point in its
 * own equal slot. Bars grow in one after another; the line draws from left to right
 * and each value and dot appears as the line reaches it.
 */
function drawChart(ctx: Ctx, el: ChartElement, t: number, rc: RenderContext): void {
  if (el.style === 'progress') return drawProgress(ctx, el, t, rc)
  const w = el.width * safeWidth(rc)
  const lineH = CHART_LABEL.size * LINE_HEIGHT
  const h = el.height + 2 * lineH
  const max = Math.max(...el.points.map((p) => p.value), 0) || 1
  const slot = w / el.points.length
  const age = t - el.start
  ctx.save()
  ctx.font = textFont(CHART_LABEL)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  placed(
    ctx,
    el,
    t,
    rc,
    w,
    h,
    (left, top) => {
      const bottom = top + lineH + el.height
      // Each point's centre, and the top of its bar or its place on the line.
      const xy = el.points.map((p, i) => ({ x: left + slot * (i + 0.5), y: bottom - (el.height * Math.max(p.value, 0)) / max }))
      // Line: how far across the line has drawn, in px.
      const drawn = left + w * easings.easeOutCubic(clamp01(age / FILL_SECONDS))
      if (el.style === 'line') {
        ctx.save()
        ctx.beginPath()
        ctx.rect(left, top, drawn - left, h)
        ctx.clip()
        ctx.beginPath()
        xy.forEach(({ x, y }) => ctx.lineTo(x, y))
        ctx.strokeStyle = el.color
        ctx.lineWidth = CHART_LINE
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        ctx.stroke()
        ctx.restore()
      }
      el.points.forEach((p, i) => {
        const { x, y } = xy[i]
        // How far this point has come in, 0 to 1.
        const k = el.style === 'bar' ? countEase(clamp01((age - i * STAGGER) / FILL_SECONDS)) : x <= drawn ? 1 : 0
        if (el.style === 'bar') {
          const barW = slot * 0.6
          const barH = (bottom - y) * k
          ctx.beginPath()
          ctx.roundRect(x - barW / 2, bottom - barH, barW, barH, [Math.min(barW / 4, barH, 16), Math.min(barW / 4, barH, 16), 0, 0])
          ctx.fillStyle = el.color
          ctx.fill()
        } else if (k) {
          ctx.beginPath()
          ctx.arc(x, y, CHART_LINE, 0, 2 * Math.PI)
          ctx.fillStyle = el.color
          ctx.fill()
        }
        ctx.fillStyle = el.labelColor
        ctx.fillText(p.label, x, bottom + lineH * 0.1, slot)
        ctx.save()
        ctx.globalAlpha *= k
        const valueY = el.style === 'bar' ? bottom - (bottom - y) * k : y - CHART_LINE
        ctx.fillText(p.value.toLocaleString('en-US'), x, valueY - lineH, slot)
        ctx.restore()
      })
    },
    true,
  )
  ctx.restore()
}

/**
 * Photos on a ring turning about a vertical axis, seen from the front: each is
 * smaller and darker the further back it is, and the back ones are drawn first.
 */
function drawCarousel(ctx: Ctx, el: ImageElement, t: number, rc: RenderContext): void {
  const photoW = el.width * safeWidth(rc)
  const photoH = photoW * CAROUSEL_ASPECT
  const photos = el.assetIds.length ? el.assetIds.map((id) => rc.images[id]) : Array(CAROUSEL_PLACEHOLDERS).fill(undefined)
  const n = photos.length
  // The ring's radius: none for one photo, so it just sits there.
  const ring = n > 1 ? photoW * 0.8 : 0
  const turn = ((CAROUSEL_TURN * SPEED[el.speed] * (t - el.start)) / 180) * Math.PI
  const items = photos
    .map((img, i) => {
      const a = turn + (2 * Math.PI * i) / n
      // 1 at the front, 0 at the back.
      return { img, x: Math.sin(a) * ring, depth: (Math.cos(a) + 1) / 2 }
    })
    .sort((a, b) => a.depth - b.depth)
  const w = photoW + 2 * ring
  placed(ctx, el, t, rc, w, photoH, (left, top) => {
    const cx = left + w / 2
    const cy = top + photoH / 2
    for (const { img, x, depth } of items) {
      const s = 0.6 + 0.4 * depth
      const pw = photoW * s
      const ph = photoH * s
      const px = cx + x - pw / 2
      const py = cy - ph / 2
      drawImageBox(ctx, img, px, py, pw, ph, el.radius * s, PLACEHOLDER)
      roundedRect(ctx, px, py, pw, ph, el.radius * s)
      ctx.fillStyle = `rgba(0, 0, 0, ${0.5 * (1 - depth)})`
      ctx.fill()
    }
  })
}

/** Photos in square cells, row by row, each entering a little after the one before it. */
function drawGrid(ctx: Ctx, el: ImageElement, t: number, rc: RenderContext): void {
  const w = el.width * safeWidth(rc)
  const cell = (w - el.gap * (el.columns - 1)) / el.columns
  // An empty grid shows one row of placeholders.
  const photos = el.assetIds.length ? el.assetIds.map((id) => rc.images[id]) : Array(el.columns).fill(undefined)
  const rows = Math.ceil(photos.length / el.columns)
  const h = rows * cell + (rows - 1) * el.gap
  placed(
    ctx,
    el,
    t,
    rc,
    w,
    h,
    (left, top) => {
      photos.forEach((img, i) => {
        const k = clamp01((t - el.start - i * STAGGER) / ENTER_SECONDS)
        if (!k) return
        const x = left + (i % el.columns) * (cell + el.gap)
        const y = top + Math.floor(i / el.columns) * (cell + el.gap)
        ctx.save()
        ctx.translate(x + cell / 2, y + cell / 2)
        if (el.entrance === 'pop') {
          const s = easings.easeOutBack(k)
          ctx.scale(s, s)
          ctx.globalAlpha *= k
        } else if (el.entrance === 'fade') {
          ctx.globalAlpha *= easings.easeOutCubic(k)
        } else {
          // Flip: turns in about its vertical axis.
          ctx.scale(easings.easeOutCubic(k), 1)
        }
        drawImageBox(ctx, img, -cell / 2, -cell / 2, cell, cell, el.radius, PLACEHOLDER)
        ctx.restore()
      })
    },
    true,
  )
}

/** The fonts the slides' text and charts use, as CSS fonts, without repeats. */
export function usedFonts(slides: Slide[]): string[] {
  const elements = slides.flatMap((s) => s.elements)
  const texts = elements.filter((el) => el.type === 'text').map((el) => textFont({ ...el, size: 100 }))
  const charts = elements.some((el) => el.type === 'chart') ? [textFont({ ...CHART_LABEL, size: 100 })] : []
  return [...new Set([...texts, ...charts])]
}

const ICONS = 'icons'

function usesEmoji(slides: Slide[]): boolean {
  return slides.some((s) => s.elements.some((el) => el.type === 'icon' && el.source === 'emoji'))
}

/**
 * What the slides need loaded before they can be drawn: their fonts, the icon
 * set if they use an icon, and Twemoji if they use an emoji. A string, so it's cheap to compare.
 */
export function drawNeeds(slides: Slide[]): string {
  return [...usedFonts(slides), ...(usesIcons(slides) ? [ICONS] : []), ...(usesEmoji(slides) ? [`16px ${EMOJI_FONT}`] : [])].join('\n')
}

/** Loads what drawNeeds names. Files download only here, so unused fonts and icons cost nothing. */
export async function prepareToDraw(needs: string): Promise<void> {
  const parts = needs ? needs.split('\n') : []
  await Promise.all(parts.map((p) => (p === ICONS ? loadIcons() : document.fonts.load(p))))
}
