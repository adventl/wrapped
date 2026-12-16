import { describe, expect, it } from 'vitest'
import { countUpText } from './textAnimations'

describe('countUpText', () => {
  it('counts the first number up from 0, keeping the text around it', () => {
    expect(countUpText('+3,870 followers', 0)).toBe('+0 followers')
    expect(countUpText('+3,870 followers', 0.5)).toBe('+1,935 followers')
    expect(countUpText('+3,870 followers', 1)).toBe('+3,870 followers')
  })

  it('keeps decimals', () => {
    expect(countUpText('4.5%', 0)).toBe('0.0%')
    expect(countUpText('4.5%', 1)).toBe('4.5%')
  })

  it('leaves text without a number alone', () => {
    expect(countUpText('Hello', 0.5)).toBe('Hello')
  })
})
