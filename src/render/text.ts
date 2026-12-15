type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/** Splits text into lines no wider than maxWidth, honouring explicit newlines. */
export function wrapText(ctx: Ctx, text: string, maxWidth: number, maxLines = Infinity): string[] {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    const words = para.split(/\s+/).filter(Boolean)
    let line = ''
    for (const word of words) {
      const next = line ? `${line} ${word}` : word
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line)
        line = word
      } else {
        line = next
      }
    }
    lines.push(line)
  }
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, '') + '…'
    return kept
  }
  return lines
}

export function font(weight: number, size: number, family: string): string {
  return `${weight} ${Math.round(size)}px "${family}", system-ui, sans-serif`
}

/** The width of the widest line, in the current font. */
export function linesWidth(ctx: Ctx, lines: string[]): number {
  return Math.max(0, ...lines.map((line) => ctx.measureText(line).width))
}
