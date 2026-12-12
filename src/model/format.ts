import type { ValueFormat } from './schema'

function trimZero(s: string): string {
  return s.replace(/\.0$/, '')
}

function decimalsOf(n: number): number {
  const s = String(n)
  const i = s.indexOf('.')
  return i < 0 ? 0 : Math.min(s.length - i - 1, 2)
}

/**
 * Formats a metric value. `target` is the final value, so a count-up keeps the
 * same number of decimals from the first frame to the last.
 */
export function formatValue(v: number, format: ValueFormat, target: number = v): string {
  switch (format) {
    case 'thousands':
      return trimZero((v / 1_000).toFixed(1)) + 'K'
    case 'millions':
      return trimZero((v / 1_000_000).toFixed(1)) + 'M'
    case 'percent':
      return v.toFixed(decimalsOf(target)) + '%'
    case 'plain':
    default: {
      const d = decimalsOf(target)
      return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
    }
  }
}
