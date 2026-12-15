import { describe, expect, it } from 'vitest'
import { loadProject } from './migrations'
import { sampleProject } from './sample'
import { SCHEMA_VERSION } from './schema'

describe('loadProject', () => {
  it('accepts a current project as it is', () => {
    const project = sampleProject()
    expect(loadProject(structuredClone(project))).toEqual(project)
  })

  it('upgrades a version 1 project (no intro or outro, only Metric slides without images)', () => {
    const sample = sampleProject()
    const v1 = {
      schemaVersion: 1,
      size: sample.size,
      themeId: sample.themeId,
      slides: sample.slides.filter((s) => s.type === 'metric').map(({ image: _image, ...s }) => s),
    }
    const project = loadProject(v1)
    expect(project.schemaVersion).toBe(SCHEMA_VERSION)
    expect(project.intro.enabled).toBe(false)
    expect(project.outro.enabled).toBe(false)
    expect(project.slides).toHaveLength(v1.slides.length)
    expect(project.slides[0]).toMatchObject({ type: 'metric', image: null })
  })

  it('upgrades a version 2 project with no dragged positions', () => {
    const sample = sampleProject()
    const { offsets: _i, ...intro } = sample.intro
    const { offsets: _o, ...outro } = sample.outro
    const v2 = { ...sample, schemaVersion: 2, intro, outro, slides: sample.slides.map(({ offsets: _s, ...s }) => s) }
    expect(loadProject(v2)).toEqual(sample)
  })

  it('rejects newer versions and damaged projects with a readable error', () => {
    expect(() => loadProject({ ...sampleProject(), schemaVersion: SCHEMA_VERSION + 1 })).toThrow(/newer version/)
    expect(() => loadProject({ ...sampleProject(), slides: 'nope' })).toThrow(/damaged/)
    expect(() => loadProject('hello')).toThrow(/not a project/)
  })
})
