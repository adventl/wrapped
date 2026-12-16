import { FONTS } from '../model/fonts'
import { LINE_HEIGHT } from '../model/templates'
import type { Slide, TextElement } from '../model/schema'
import { drawEntering, entranceTween, pausedTimeline } from './anim'
import { safeHeight, safeWidth, type Ctx, type RenderContext } from './context'
import { easings } from './easing'
import { font, linesWidth, wrapText } from './text'

/** Seconds an element takes to enter. */
const ENTER_SECONDS = 0.5
/** How every element enters, until text animations let each choose. */
const ENTRANCE = 'rise'

export function textFont(el: Pick<TextElement, 'font' | 'bold' | 'size'>): string {
  const f = FONTS[el.font]
  return font(el.bold ? f.bold : f.regular, el.size, f.family)
}

/** Draws a card's elements at `t` seconds into it, in list order. */
export function drawElements(ctx: Ctx, slide: Slide, t: number, rc: RenderContext): void {
  for (const el of slide.elements) drawText(ctx, el, t, rc)
}

/**
 * The anchor (see TextElement) is kept within one card's width and height of
 * the card, so an element can wait off the card but never get lost.
 */
function clampAnchor(v: number, size: number): number {
  return Math.min(Math.max(v, -size), 2 * size)
}

function drawText(ctx: Ctx, el: TextElement, t: number, rc: RenderContext): void {
  const { safe, width: W, height: H } = rc
  const enter = { k: 0 }
  pausedTimeline(easings.easeOutQuart).add(enter, entranceTween(ENTRANCE, ENTER_SECONDS), el.start).seek(t)

  ctx.font = textFont(el)
  const lines = wrapText(ctx, el.text || 'Text', el.width * safeWidth(rc))
  const lineH = el.size * LINE_HEIGHT
  const w = linesWidth(ctx, lines)
  const h = lines.length * lineH
  const ax = clampAnchor(safe.left + el.x * safeWidth(rc), W)
  const ay = clampAnchor(safe.top + el.y * safeHeight(rc), H)
  const left = el.align === 'left' ? ax : el.align === 'center' ? ax - w / 2 : ax - w
  const top = ay - h / 2
  rc.hits?.push({ id: el.id, x: left, y: top, w, h, anchor: { x: (ax - safe.left) / safeWidth(rc), y: (ay - safe.top) / safeHeight(rc) } })

  ctx.textBaseline = 'top'
  ctx.textAlign = el.align
  ctx.fillStyle = el.color
  ctx.save()
  // An empty text shows a faint placeholder, so it can still be found and dragged.
  if (!el.text) ctx.globalAlpha *= 0.45
  drawEntering(ctx, ENTRANCE, enter.k, left + w / 2, ay, () => {
    lines.forEach((line, i) => ctx.fillText(line, ax, top + i * lineH))
  })
  ctx.restore()
}

/** The fonts the slides' text uses, as CSS fonts, without repeats. Canvas text needs them loaded first. */
export function usedFonts(slides: Slide[]): string[] {
  return [...new Set(slides.flatMap((s) => s.elements.map((el) => textFont({ ...el, size: 100 }))))]
}

/** Loads fonts from usedFonts. Font files download only here, so unused fonts cost nothing. */
export async function loadFonts(fonts: string[]): Promise<void> {
  await Promise.all(fonts.map((f) => document.fonts.load(f)))
}
