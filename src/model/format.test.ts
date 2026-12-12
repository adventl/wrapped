import { describe, expect, it } from 'vitest'
import { formatValue } from './format'

describe('formatValue', () => {
  it('formats each style', () => {
    expect(formatValue(12400, 'plain')).toBe('12,400')
    expect(formatValue(12400, 'thousands')).toBe('12.4K')
    expect(formatValue(1_000_000, 'millions')).toBe('1M')
    expect(formatValue(1_240_000, 'millions')).toBe('1.2M')
    expect(formatValue(8.4, 'percent')).toBe('8.4%')
  })

  it('keeps the final value\'s decimals during a count-up', () => {
    expect(formatValue(3.1234, 'plain', 8.45)).toBe('3.12')
    expect(formatValue(0, 'percent', 8.4)).toBe('0.0%')
    expect(formatValue(1234.6, 'plain', 5000)).toBe('1,235')
  })
})
