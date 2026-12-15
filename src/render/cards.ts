import type { Intro, Outro } from '../model/schema'
import type { Ctx } from '../slides/types'
import { drawPlaced, type RenderContext } from './context'
import { drawEntering, entranceTween, pausedTimeline } from './anim'
import { easings } from './easing'
import { font, wrapText } from './text'

interface Line {
  /** The paragraph's key; its lines are dragged together. */
  key: string
  text: string
  font: string
  color: string
  /** Line height in px. */
  height: number
  /** Seconds into the card when the line starts to fade and rise in. */
  at: number
  /** Extra space above the line, in px. */
  gapBefore: number
}

/** Centres a block of lines in the safe area; each enters at its own time, in the theme's style. */
function drawCentred(ctx: Ctx, lines: Line[], t: number, rc: RenderContext): void {
  const { safe, width: W, height: H, theme } = rc
  // How far each line has entered, 0 → 1 (may overshoot).
  const enter = theme.motion.entrance
  const shown = lines.map(() => ({ k: 0 }))
  const tl = pausedTimeline(easings[theme.motion.easing])
  shown.forEach((v, i) => tl.add(v, entranceTween(enter, 0.5), lines[i].at))
  tl.seek(t)
  const blockH = lines.reduce((h, l) => h + l.gapBefore + l.height, 0)
  let y = safe.top + (H - safe.top - safe.bottom - blockH) / 2
  const x = safe.left + (W - safe.left - safe.right) / 2

  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'
  lines.forEach((line, i) => {
    y += line.gapBefore
    ctx.font = line.font
    ctx.fillStyle = line.color
    const w = ctx.measureText(line.text).width
    drawPlaced(ctx, rc, line.key, { x: x - w / 2, y, w, h: line.height }, () =>
      drawEntering(ctx, enter, shown[i].k, x, y + line.height / 2, () => ctx.fillText(line.text, x, y)),
    )
    y += line.height
  })
  ctx.textAlign = 'left'
}

interface Para {
  key: string
  text: string
  font: string
  size: number
  color: string
  at: number
  maxLines: number
  lineHeight: number
  /** Space above the paragraph, as a fraction of its font size. */
  gap: number
}

/** Wraps paragraphs into lines; empty paragraphs are left out. */
function layout(ctx: Ctx, paras: Para[], maxW: number): Line[] {
  return paras
    .filter((p) => p.text.trim())
    .flatMap((p) => {
      ctx.font = p.font
      return wrapText(ctx, p.text, maxW, p.maxLines).map((text, i) => ({
        key: p.key,
        text,
        font: p.font,
        color: p.color,
        height: p.size * p.lineHeight,
        at: p.at,
        gapBefore: i === 0 ? p.size * p.gap : 0,
      }))
    })
}

export function drawIntro(ctx: Ctx, intro: Intro, t: number, rc: RenderContext): void {
  const { type, colors } = rc.theme
  const maxW = rc.width - rc.safe.left - rc.safe.right
  const yearSize = type.scale.value * 0.7
  const titleSize = type.scale.name * 1.1
  const lines = layout(
    ctx,
    [
      { key: 'year', text: intro.year, font: font(type.displayWeight, yearSize, type.displayFamily), size: yearSize, color: colors.accent, at: 0.1, maxLines: 1, lineHeight: 1.05, gap: 0 },
      { key: 'title', text: intro.title, font: font(type.bodyStrongWeight, titleSize, type.bodyFamily), size: titleSize, color: colors.text, at: 0.35, maxLines: 3, lineHeight: 1.15, gap: 0.2 },
      { key: 'subtitle', text: intro.subtitle, font: font(type.bodyWeight, type.scale.text, type.bodyFamily), size: type.scale.text, color: colors.muted, at: 0.6, maxLines: 2, lineHeight: 1.4, gap: 0.6 },
      { key: 'handle', text: intro.handle, font: font(type.bodyStrongWeight, type.scale.label, type.bodyFamily), size: type.scale.label, color: colors.accent, at: 0.85, maxLines: 1, lineHeight: 1.4, gap: 2 },
    ],
    maxW,
  )
  drawCentred(ctx, lines, t, rc)
}

export function drawOutro(ctx: Ctx, outro: Outro, t: number, rc: RenderContext): void {
  const { type, colors } = rc.theme
  const maxW = rc.width - rc.safe.left - rc.safe.right
  const lineSize = type.scale.name * 1.2
  const lines = layout(
    ctx,
    [
      { key: 'line', text: outro.line, font: font(type.bodyStrongWeight, lineSize, type.bodyFamily), size: lineSize, color: colors.text, at: 0.1, maxLines: 4, lineHeight: 1.15, gap: 0 },
      { key: 'handle', text: outro.handle, font: font(type.bodyStrongWeight, type.scale.label, type.bodyFamily), size: type.scale.label, color: colors.accent, at: 0.5, maxLines: 1, lineHeight: 1.4, gap: 1.5 },
    ],
    maxW,
  )
  drawCentred(ctx, lines, t, rc)
}
