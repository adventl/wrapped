import { describe, expect, it } from 'vitest'
import { loadProject } from './migrations'

describe('loadProject', () => {
  it('upgrades schema 5 backgrounds, spreading their colours evenly', () => {
    const v5 = { schemaVersion: 5, size: '9:16', music: null, slides: [{ id: 's', duration: 4, elements: [], background: { colors: ['#000', '#888', '#fff'], angle: 90 } }] }
    const bg = loadProject(v5).slides[0].background
    expect(bg.colors).toEqual([
      { color: '#000', at: 0 },
      { color: '#888', at: 0.5 },
      { color: '#fff', at: 1 },
    ])
    expect(bg).toMatchObject({ kind: 'linear', angle: 90, turn: 'normal', breathe: 'normal', photo: null, effects: [] })
  })
})
