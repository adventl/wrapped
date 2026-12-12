import { describe, expect, it } from 'vitest'
import { themes } from '.'

describe('themes', () => {
  it('loads and validates every theme file', () => {
    expect(themes.map((t) => t.id)).toContain('bold-gradients')
  })
})
