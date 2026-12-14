import { describe, expect, it } from 'vitest'
import { loadProject } from './migrations'
import { sampleProject } from './sample'
import { SCHEMA_VERSION } from './schema'

describe('loadProject', () => {
  it('accepts a current project as it is', () => {
    const project = sampleProject()
    expect(loadProject(structuredClone(project))).toEqual(project)
  })

  it('upgrades a version 1 project (no intro or outro)', () => {
    const { intro: _intro, outro: _outro, ...v1 } = { ...sampleProject(), schemaVersion: 1 }
    const project = loadProject(v1)
    expect(project.schemaVersion).toBe(SCHEMA_VERSION)
    expect(project.intro.enabled).toBe(false)
    expect(project.outro.enabled).toBe(false)
    expect(project.slides).toHaveLength(3)
  })

  it('rejects newer versions and damaged projects with a readable error', () => {
    expect(() => loadProject({ ...sampleProject(), schemaVersion: SCHEMA_VERSION + 1 })).toThrow(/newer version/)
    expect(() => loadProject({ ...sampleProject(), slides: 'nope' })).toThrow(/damaged/)
    expect(() => loadProject('hello')).toThrow(/not a project/)
  })
})
