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
/** How many placeholders an empty carousel or slide shows. */
const CAROUSEL_PLACEHOLDERS = 3
/** A slide at normal speed moves this many photos along per second. */
const SLIDE_PHOTOS = 1
/** Seconds a carousel, slide or grid highlight takes to land on its stop-on photo, at most. */
const LAND_SECONDS = 3
/** Seconds it stays landed before the element ends, at least, where the element is long enough. */
const HOLD_SECONDS = 1
/** How many times a grid highlight jumps before it lands on the stop-on photo. */
const GRID_HOPS = 10
/** With no stop-on photo, a grid highlight jumps every this many seconds. */
const HOP_SECONDS = 0.3
/** A grid highlight's outline width in px, and how dark the other photos get. */
const HIGHLIGHT_LINE = 10
const HIGHLIGHT_DIM = 0.5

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
    // An image's motion lands before the element or the card ends, whichever is first.
    else if (el.type === 'image') drawImage(ctx, { ...el, end: Math.min(el.end, slide.duration) }, t, rc)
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
  if (el.layout === 'slide') return drawSlide(ctx, el, t, rc)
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

/** Where the stop-on photo is in the list, or -1 if there is none. */
function stopIndex(el: ImageElement): number {
  return el.stopOn ? el.assetIds.indexOf(el.stopOn) : -1
}

/** Seconds the motion takes to land on the stop-on photo when it starts at `from`, so it holds there until the element ends. */
function landSeconds(el: ImageElement, from: number): number {
  return Math.max(Math.min(LAND_SECONDS, el.end - from - HOLD_SECONDS), 0.5)
}

/**
 * How far a moving layout has gone `age` seconds in, in its own unit, at `perSecond` units a second.
 * With a stop, it slows down over `land` seconds to end exactly on `stopAt`, having run as far as
 * `land` seconds at full speed would take it; without one (stopAt null), it keeps going.
 */
function travel(age: number, perSecond: number, stopAt: number | null, land: number): number {
  if (stopAt === null) return perSecond * age
  return stopAt - perSecond * land * (1 - easings.easeOutCubic(clamp01(age / land)))
}

/**
 * Photos on a ring turning about a vertical axis, seen from the front: each is
 * smaller and darker the further back it is, and the back ones are drawn first.
 * With a stop-on photo, the ring slows down until that photo faces front.
 */
function drawCarousel(ctx: Ctx, el: ImageElement, t: number, rc: RenderContext): void {
  const photoW = el.width * safeWidth(rc)
  const photoH = photoW * CAROUSEL_ASPECT
  const photos = el.assetIds.length ? el.assetIds.map((id) => rc.images[id]) : Array(CAROUSEL_PLACEHOLDERS).fill(undefined)
  const n = photos.length
  // The ring's radius, wider by the gap: none for one photo, so it just sits there.
  const ring = n > 1 ? photoW * 0.8 + el.gap : 0
  const stop = stopIndex(el)
  // Photo i faces front when the turn is -2πi/n.
  const turn = travel(t - el.start, (CAROUSEL_TURN * SPEED[el.speed] * Math.PI) / 180, stop < 0 ? null : (-2 * Math.PI * stop) / n, landSeconds(el, el.start))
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

/**
 * 4:5 photos in a row that slides to the left, starting with the first photo in
 * the middle, so each photo passes once and never comes back. With a stop-on
 * photo, the strip slides in from the right and slows down until that photo is
 * in the middle.
 */
function drawSlide(ctx: Ctx, el: ImageElement, t: number, rc: RenderContext): void {
  const photoW = el.width * safeWidth(rc)
  const photoH = photoW * CAROUSEL_ASPECT
  const photos = el.assetIds.length ? el.assetIds.map((id) => rc.images[id]) : Array(CAROUSEL_PLACEHOLDERS).fill(undefined)
  const pitch = photoW + el.gap
  const stop = stopIndex(el)
  // How many photos along the strip has moved.
  const moved = travel(t - el.start, SLIDE_PHOTOS * SPEED[el.speed], stop < 0 ? null : stop, landSeconds(el, el.start))
  // The box holds the middle photo and its two neighbours; the strip runs past it.
  const w = photoW + 2 * pitch
  placed(ctx, el, t, rc, w, photoH, (left, top) => {
    photos.forEach((img, i) => {
      const x = left + pitch + (i - moved) * pitch
      drawImageBox(ctx, img, x, top, photoW, photoH, el.radius, PLACEHOLDER)
    })
  })
}

/** A seeded random number generator (mulberry32): the same seed always gives the same numbers. */
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** A number from a string (FNV-1a), to seed an element's random sequence. */
function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * Which of a grid's n cells is highlighted `age` seconds after the highlight starts.
 * It jumps to a random other cell every HOP_SECONDS; with a stop-on photo, the jumps
 * slow down over `land` seconds and the last one lands on it. The jumps come from a
 * sequence seeded by the element's id, so every frame (preview and export) agrees.
 */
export function highlightedCell(n: number, stop: number, age: number, land: number, id: string): number {
  if (n < 2) return 0
  const random = seededRandom(hash(id))
  const jumpFrom = (cell: number) => (cell + 1 + Math.floor(random() * (n - 1))) % n
  if (stop < 0) {
    let cell = Math.floor(random() * n)
    for (let j = Math.floor(age / HOP_SECONDS); j > 0; j--) cell = jumpFrom(cell)
    return cell
  }
  // Jump j happens at land · (j / GRID_HOPS)², so the gaps grow; jump GRID_HOPS lands on the stop.
  const jumps = Math.min(GRID_HOPS, Math.floor(GRID_HOPS * Math.sqrt(age / land)))
  // Walk back from the stop, so the cells before it are random too.
  let cell = stop
  for (let j = GRID_HOPS; j > jumps; j--) cell = jumpFrom(cell)
  return cell
}

/**
 * Photos in square cells, row by row, each entering a little after the one before it.
 * Once all have entered, a highlight jumps from photo to photo at random, landing on
 * the stop-on photo if there is one; the other photos are dimmed.
 */
function drawGrid(ctx: Ctx, el: ImageElement, t: number, rc: RenderContext): void {
  const w = el.width * safeWidth(rc)
  const cell = (w - el.gap * (el.columns - 1)) / el.columns
  // An empty grid shows one row of placeholders.
  const photos = el.assetIds.length ? el.assetIds.map((id) => rc.images[id]) : Array(el.columns).fill(undefined)
  const rows = Math.ceil(photos.length / el.columns)
  const h = rows * cell + (rows - 1) * el.gap
  // The highlight starts once every photo has entered.
  const highlightFrom = el.start + (photos.length - 1) * STAGGER + ENTER_SECONDS
  const lit = t >= highlightFrom ? highlightedCell(photos.length, stopIndex(el), t - highlightFrom, landSeconds(el, highlightFrom), el.id) : -1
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
        if (lit >= 0) {
          roundedRect(ctx, -cell / 2, -cell / 2, cell, cell, el.radius)
          if (i === lit) {
            ctx.strokeStyle = '#ffffff'
            ctx.lineWidth = HIGHLIGHT_LINE
            ctx.stroke()
          } else {
            ctx.fillStyle = `rgba(0, 0, 0, ${HIGHLIGHT_DIM})`
            ctx.fill()
          }
        }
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
