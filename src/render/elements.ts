import { FONTS } from '../model/fonts'
import { LINE_HEIGHT } from '../model/templates'
import type { Element, IconElement, ImageElement, Slide, TextElement } from '../model/schema'
import { drawEntering, entranceTween, pausedTimeline } from './anim'
import { safeHeight, safeWidth, type Ctx, type RenderContext } from './context'
import { easings } from './easing'
import { animatedElement, hasKeyframes } from './keyframes'
import { iconPaths, loadIcons, usesIcons } from './icons'
import { drawImageBox } from './image'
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
    else drawIcon(ctx, el, t, rc)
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
): void {
  const { safe, width: W, height: H } = rc
  const ax = clampAnchor(safe.left + el.x * safeWidth(rc), W)
  const ay = clampAnchor(safe.top + el.y * safeHeight(rc), H)
  const left = ax - w / 2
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

function drawText(ctx: Ctx, el: TextElement, t: number, rc: RenderContext): void {
  ctx.font = textFont(el)
  const wrapWidth = el.width * safeWidth(rc)
  const lines = wrapText(ctx, el.text || 'Text', wrapWidth)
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
    wrapWidth,
    lines.length * lineH,
    (left, top) => drawAnimatedText(ctx, { ...el, animation }, lines, { left, top, w: wrapWidth, lineH }, t - el.start, wrapWidth),
    animation !== 'rise',
  )
  ctx.restore()
}

function drawImage(ctx: Ctx, el: ImageElement, t: number, rc: RenderContext): void {
  const img = el.assetId ? rc.images[el.assetId] : undefined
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

/** The fonts the slides' text uses, as CSS fonts, without repeats. */
export function usedFonts(slides: Slide[]): string[] {
  const texts = slides.flatMap((s) => s.elements.filter((el) => el.type === 'text'))
  return [...new Set(texts.map((el) => textFont({ ...el, size: 100 })))]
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
