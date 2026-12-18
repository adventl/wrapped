import { FONTS } from '../model/fonts'
import { LINE_HEIGHT } from '../model/templates'
import type { ChartElement, Element, IconElement, ImageElement, Slide, TextElement } from '../model/schema'
import { drawEntering, entranceTween, pausedTimeline } from './anim'
import { safeHeight, safeWidth, type Ctx, type RenderContext } from './context'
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
/** An image layout's speed setting of 1 (instant) moves this many times faster than normal, when there is no stop-on photo to show at once. */
const TOP_SPEED = 4
/** A carousel at normal speed turns this many degrees per second. */
const CAROUSEL_TURN = 45
/** A carousel's viewer is this many ring radii from its centre, so the back photo is half the front one's size. */
const CAMERA = 3
/** How far back photos rise, per ring radius they are behind the front: a view from a little above. */
const TILT = 0.25
/** A carousel ring's largest radius, as a share of the safe area's width: wider ones run off the card. */
const CAROUSEL_MAX_RING = 0.7
/** Opacity of the photo at the back of a carousel; the front one is fully opaque. */
const BACK_OPACITY = 0.2
/** Height over width of a Rectangle photo: 4:5, like Instagram's portrait posts. */
const RECTANGLE_ASPECT = 1.25
/** How many placeholders an empty carousel or slide shows. */
const CAROUSEL_PLACEHOLDERS = 3
/** A slide at normal speed moves this many photos along per second. */
const SLIDE_PHOTOS = 1
/** Seconds a carousel, slide or grid highlight stays on its stop-on photo before the element ends, at least, where the element is long enough. */
const HOLD_SECONDS = 1
/** Shares of a stopping motion's time spent speeding up and slowing down; in between it runs at full speed. */
const SPEED_UP = 0.25
const SLOW_DOWN = 0.4
/** A stopping motion's average speed, as a share of its full speed. */
const AVERAGE_SPEED = SPEED_UP / 2 + (1 - SPEED_UP - SLOW_DOWN) + SLOW_DOWN / 3
/** Seconds a motion with no stop-on photo takes to reach full speed. */
const SPEED_UP_SECONDS = 1
/** At full speed, a grid's spotlight glides to a nearby photo every this many seconds. */
const HOP_SECONDS = 0.5
/** How many cells away (across, down or diagonally) the spotlight's next photo can be. */
const HOP_REACH = 2
/** Seconds over which all of a grid's photos start to enter, at most. */
const GRID_ENTER_SPREAD = 1.5
/** Size and darkening of grid photos outside the spotlight, and size of the one in its middle. */
const REST_SCALE = 0.8
const REST_DIM = 0.6
const SPOT_SCALE = 1.15
/** Photos up to SPOT_CORE cells from the spotlight's middle are fully lit; it fades out by SPOT_RADIUS cells. */
const SPOT_CORE = 0.5
const SPOT_RADIUS = 2.2
/** Seconds the spotlight takes to fade in once the photos have entered. */
const SPOT_IN_SECONDS = 0.5
/** Once the spotlight stops, the stop-on photo grows to this size over LAND_SECONDS while the others go back to rest. */
const LAND_SCALE = 2.5
const LAND_SECONDS = 0.6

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
  // Original shape without an image yet: a square placeholder.
  const h = el.shape !== 'original' ? w * aspect(el) : img ? (w * img.height) / img.width : w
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

/** Height over width of each photo, by shape. Only Single draws 'original'; elsewhere it falls back to a rectangle. */
function aspect(el: ImageElement): number {
  return el.shape === 'square' ? 1 : RECTANGLE_ASPECT
}

/** How fast an image layout moves, as a multiple of normal. */
function speedOf(el: ImageElement): number {
  return el.speed * TOP_SPEED
}

/** Seconds a stopping motion that starts at `from` has to land, so it holds on the stop-on photo until the element ends. */
function motionSeconds(el: ImageElement, from: number): number {
  return Math.max(el.end - from - HOLD_SECONDS, 0.5)
}

/** How far a motion with no stop has gone `age` seconds in: it speeds up to `perSecond` units a second, then keeps going. */
function freeTravel(age: number, perSecond: number): number {
  const a = SPEED_UP_SECONDS
  return perSecond * (age < a ? (age * age) / (2 * a) : age - a / 2)
}

/**
 * How far a stopping motion has gone, 0 to 1, at `u` (0 to 1) of its time: it speeds up,
 * runs at full speed, then slows down onto its end, without any jump in speed.
 */
function stoppingEase(u: number): number {
  u = clamp01(u)
  const cruise = 1 - SPEED_UP - SLOW_DOWN
  // Distance in units of full speed × the motion's time.
  const d =
    u < SPEED_UP
      ? (u * u) / (2 * SPEED_UP)
      : u < SPEED_UP + cruise
        ? SPEED_UP / 2 + (u - SPEED_UP)
        : SPEED_UP / 2 + cruise + (SLOW_DOWN / 3) * easings.easeOutCubic((u - SPEED_UP - cruise) / SLOW_DOWN)
  return d / AVERAGE_SPEED
}

/**
 * Photos on a ring turning about a vertical axis, seen from a little above and in
 * perspective: each is smaller, darker and higher the further back it is, and the
 * back ones are drawn first. The ring is just big enough for photos at the
 * front to sit the gap apart, up to CAROUSEL_MAX_RING.
 * With a stop-on photo, the ring slows down until that photo faces front.
 */
function drawCarousel(ctx: Ctx, el: ImageElement, t: number, rc: RenderContext): void {
  const photoW = el.width * safeWidth(rc)
  const photoH = photoW * aspect(el)
  const photos = el.assetIds.length ? el.assetIds.map((id) => rc.images[id]) : Array(CAROUSEL_PLACEHOLDERS).fill(undefined)
  const n = photos.length
  // Size and position of a photo at angle a (0 = front) on a ring of radius 1.
  const scale = (a: number) => (CAMERA - 1) / (CAMERA - Math.cos(a))
  const step = (2 * Math.PI) / n
  // The radius that keeps the gap between the front photo and its neighbours, or, with
  // fewer than 4 photos, between the two closest to the front when they pass it.
  // None for one photo, so it just sits there.
  const fit =
    n >= 4
      ? (el.gap + (photoW * (1 + scale(step))) / 2) / (Math.sin(step) * scale(step))
      : (photoW + el.gap) / (2 * Math.sin(Math.PI / n))
  const ring = n > 1 ? Math.min(fit, CAROUSEL_MAX_RING * safeWidth(rc)) : 0
  const project = (a: number) => {
    const s = scale(a)
    return { s, x: Math.sin(a) * ring * s, y: -(1 - Math.cos(a)) * ring * TILT * s }
  }
  const stop = stopIndex(el)
  const perSecond = (CAROUSEL_TURN * speedOf(el) * Math.PI) / 180
  const turn = stop < 0 ? freeTravel(t - el.start, perSecond) : carouselLanding(el, n, stop, t, perSecond)
  const items = photos
    .map((img, i) => {
      const a = turn + (2 * Math.PI * i) / n
      return { img, ...project(a), cos: Math.cos(a) }
    })
    .sort((a, b) => a.cos - b.cos)
  // The box fits the widest any photo gets over a half turn, and the back photo's lift.
  let half = 0
  for (let i = 0; i <= 90; i++) {
    const { s, x } = project((Math.PI * i) / 90)
    half = Math.max(half, x + (photoW * s) / 2)
  }
  const w = 2 * half
  const lift = -project(Math.PI).y
  placed(ctx, el, t, rc, w, photoH + lift, (left, top) => {
    const cx = left + w / 2
    const cy = top + lift + photoH / 2
    for (const { img, s, x, y, cos } of items) {
      const pw = photoW * s
      const ph = photoH * s
      const px = cx + x - pw / 2
      const py = cy + y - ph / 2
      // Photos fade sharply away from the front, down to BACK_OPACITY at the back.
      ctx.save()
      ctx.globalAlpha *= BACK_OPACITY + (1 - BACK_OPACITY) * ((1 + cos) / 2) ** 7
      drawImageBox(ctx, img, px, py, pw, ph, el.radius * s, PLACEHOLDER)
      roundedRect(ctx, px, py, pw, ph, el.radius * s)
      ctx.fillStyle = `rgba(0, 0, 0, ${0.25 * (1 - cos)})`
      ctx.fill()
      ctx.restore()
    }
  })
}

/**
 * How far the ring of n photos has turned at `t` when it stops on photo `stop`: it starts with
 * the first photo at the front and turns as many whole extra turns as full speed allows.
 */
function carouselLanding(el: ImageElement, n: number, stop: number, t: number, perSecond: number): number {
  const seconds = motionSeconds(el, el.start)
  // Photo i faces front when the turn is -2πi/n, give or take whole turns.
  const round = 2 * Math.PI
  const end = (((-round * stop) / n) % round + round) % round
  const turns = Math.max(end ? 0 : 1, Math.round((perSecond * seconds * AVERAGE_SPEED - end) / round))
  if (el.speed >= 1) return end
  if (!perSecond) return 0
  return (end + round * turns) * stoppingEase((t - el.start) / seconds)
}

/**
 * Photos in a row that slides to the left, starting with the first photo in
 * the middle, so each photo passes once and never comes back. With a stop-on
 * photo, the strip speeds up and slows down until that photo is in the middle.
 */
function drawSlide(ctx: Ctx, el: ImageElement, t: number, rc: RenderContext): void {
  const photoW = el.width * safeWidth(rc)
  const photoH = photoW * aspect(el)
  const photos = el.assetIds.length ? el.assetIds.map((id) => rc.images[id]) : Array(CAROUSEL_PLACEHOLDERS).fill(undefined)
  const pitch = photoW + el.gap
  const stop = stopIndex(el)
  const perSecond = SLIDE_PHOTOS * speedOf(el)
  // How many photos along the strip has moved.
  const moved = stop < 0 ? freeTravel(t - el.start, perSecond) : slideLanding(el, stop, t, perSecond)
  // The box holds the middle photo and its two neighbours; the strip runs past it.
  const w = photoW + 2 * pitch
  placed(ctx, el, t, rc, w, photoH, (left, top) => {
    if (pitch <= 0) return
    // The strip loops: slot j shows photo j mod n. Only the slots on the card are drawn.
    const first = Math.ceil(moved + (-rc.width - photoW - left - pitch) / pitch)
    const last = Math.floor(moved + (2 * rc.width - left - pitch) / pitch)
    for (let j = first; j <= last; j++) {
      const img = photos[((j % photos.length) + photos.length) % photos.length]
      drawImageBox(ctx, img, left + pitch + (j - moved) * pitch, top, photoW, photoH, el.radius, PLACEHOLDER)
    }
  })
}

/**
 * How many photos along a slide has moved at `t` when it stops on photo `stop`. It starts with
 * the first photo in the middle (or, to stop on the first, one photo to the right of it) and is
 * never faster than full speed, so it may land early and hold longer.
 */
function slideLanding(el: ImageElement, stop: number, t: number, perSecond: number): number {
  const distance = Math.max(stop, 1)
  if (el.speed >= 1) return stop
  if (!perSecond) return stop - distance
  const seconds = Math.min(motionSeconds(el, el.start), distance / (perSecond * AVERAGE_SPEED))
  return stop - distance + distance * stoppingEase((t - el.start) / seconds)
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

/** How many cells apart cells a and b of a grid are, counting diagonals as one. */
function cellsApart(a: number, b: number, columns: number): number {
  return Math.max(Math.abs((a % columns) - (b % columns)), Math.abs(Math.floor(a / columns) - Math.floor(b / columns)))
}

/**
 * Which of a grid's n cells the spotlight is heading for `age` seconds after it starts.
 * It glides to a random other cell up to HOP_REACH away, faster and faster up to one every HOP_SECONDS at `speed` 1 (times normal);
 * at TOP_SPEED it lands on the stop-on photo at once, and at 0 it stays still;
 * with a stop-on photo, it then slows down so the last glide, `seconds` in, ends on it.
 * The cells come from a sequence seeded by the element's id, so every frame (preview and export) agrees.
 */
export function highlightedCell(n: number, stop: number, age: number, seconds: number, id: string, speed = 1, columns = n): Highlight {
  if (n < 2) return { cell: 0, prev: 0, k: 1 }
  const random = seededRandom(hash(id))
  const jumpFrom = (cell: number) => {
    const near = Array.from({ length: n }, (_, i) => i).filter((i) => i !== cell && cellsApart(i, cell, columns) <= HOP_REACH)
    return near[Math.floor(random() * near.length)]
  }
  // The cells it visits, in order, and how many jumps along it is (fractions are part way to the next jump).
  const cells: number[] = []
  let jumps: number
  if (stop < 0) {
    jumps = freeTravel(age, speed / HOP_SECONDS)
    cells.push(Math.floor(random() * n))
    while (cells.length <= jumps) cells.push(jumpFrom(cells[cells.length - 1]))
  } else {
    const hops = Math.max(1, Math.round((seconds * AVERAGE_SPEED * speed) / HOP_SECONDS))
    jumps = speed >= TOP_SPEED ? hops : speed ? hops * stoppingEase(age / seconds) : 0
    // Walk back from the stop, so the cells before it are random too.
    cells.unshift(stop)
    while (cells.length <= hops) cells.unshift(jumpFrom(cells[0]))
  }
  const j = Math.min(Math.floor(jumps), cells.length - 1)
  const landed = j === cells.length - 1 && stop >= 0
  return { cell: cells[j], prev: cells[Math.max(j - 1, 0)], k: j === 0 || landed ? 1 : clamp01(jumps - j) }
}

/** The cell the spotlight is heading for, the one it left, and how far (0 to 1) it has glided between them. */
export interface Highlight {
  cell: number
  prev: number
  k: number
}

/**
 * Small, dimmed photos in cells, row by row, each entering a little after the one before it.
 * Once all have entered, a spotlight fades in and glides from photo to photo: photos near
 * its middle grow to full size and light up. If there is a stop-on photo, the spotlight
 * stops on it, then that photo grows big while the others go back to rest.
 */
function drawGrid(ctx: Ctx, el: ImageElement, t: number, rc: RenderContext): void {
  const w = el.width * safeWidth(rc)
  const cell = (w - el.gap * (el.columns - 1)) / el.columns
  const cellH = cell * aspect(el)
  // An empty grid shows one row of placeholders.
  const photos = el.assetIds.length ? el.assetIds.map((id) => rc.images[id]) : Array(el.columns).fill(undefined)
  const rows = Math.ceil(photos.length / el.columns)
  const h = rows * cellH + (rows - 1) * el.gap
  // Many photos enter closer together, so they all start within GRID_ENTER_SPREAD.
  const stagger = Math.min(STAGGER, GRID_ENTER_SPREAD / Math.max(photos.length - 1, 1))
  // The spotlight starts once every photo has entered.
  const spotFrom = el.start + (photos.length - 1) * stagger + ENTER_SECONDS
  const stop = stopIndex(el)
  const seconds = motionSeconds(el, spotFrom)
  const lit = highlightedCell(photos.length, stop, Math.max(t - spotFrom, 0), seconds, el.id, speedOf(el), el.columns)
  // The spotlight's middle, in cells, part way along its glide.
  const colOf = (i: number) => i % el.columns
  const rowOf = (i: number) => Math.floor(i / el.columns)
  const col = colOf(lit.prev) + (colOf(lit.cell) - colOf(lit.prev)) * lit.k
  const row = rowOf(lit.prev) + (rowOf(lit.cell) - rowOf(lit.prev)) * lit.k
  const fadeIn = clamp01((t - spotFrom) / SPOT_IN_SECONDS)
  // How far it has landed on the stop-on photo; at top speed it is there at once.
  const landAt = spotFrom + (speedOf(el) >= TOP_SPEED ? 0 : seconds)
  const land = stop >= 0 && speedOf(el) > 0 ? easings.easeOutCubic(clamp01((t - landAt) / LAND_SECONDS)) : 0
  // Each photo's size and dimming: how much light it gets falls off with its distance from the spotlight's middle.
  const look = photos.map((_, i) => {
    const d = Math.hypot(colOf(i) - col, rowOf(i) - row)
    const u = clamp01((d - SPOT_CORE) / (SPOT_RADIUS - SPOT_CORE))
    const light = fadeIn * (1 - u * u * (3 - 2 * u)) * (i === stop ? 1 : 1 - land)
    const scale = REST_SCALE + (SPOT_SCALE - REST_SCALE) * light + (i === stop ? (LAND_SCALE - SPOT_SCALE) * land : 0)
    return { scale, dim: REST_DIM * (1 - light) }
  })
  // Smaller photos are drawn first, so bigger ones overlap them.
  const order = photos.map((_, i) => i).sort((a, b) => look[a].scale - look[b].scale)
  placed(
    ctx,
    el,
    t,
    rc,
    w,
    h,
    (left, top) => {
      order.forEach((i) => {
        const img = photos[i]
        const k = clamp01((t - el.start - i * stagger) / ENTER_SECONDS)
        if (!k) return
        const x = left + (i % el.columns) * (cell + el.gap)
        const y = top + Math.floor(i / el.columns) * (cellH + el.gap)
        const { scale, dim } = look[i]
        ctx.save()
        ctx.translate(x + cell / 2, y + cellH / 2)
        ctx.scale(scale, scale)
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
        drawImageBox(ctx, img, -cell / 2, -cellH / 2, cell, cellH, el.radius, PLACEHOLDER)
        if (dim) {
          roundedRect(ctx, -cell / 2, -cellH / 2, cell, cellH, el.radius)
          ctx.fillStyle = `rgba(0, 0, 0, ${dim})`
          ctx.fill()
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
