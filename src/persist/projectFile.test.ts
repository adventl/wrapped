import { zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { sampleProject } from '../model/sample'
import { decodeProjectFile, encodeProjectFile } from './projectFile'

describe('project file', () => {
  it('round-trips the project and its assets', () => {
    const project = sampleProject()
    const asset = { id: 'abc-123', type: 'image/png', bytes: new Uint8Array([1, 2, 3]) }
    const decoded = decodeProjectFile(encodeProjectFile(project, [asset]))
    expect(decoded.project).toEqual(project)
    expect(decoded.assets).toEqual([asset])
  })

  it('explains what is wrong with a bad file', () => {
    expect(() => decodeProjectFile(new Uint8Array([1, 2, 3]))).toThrow(/not a project file/)
    expect(() => decodeProjectFile(zipSync({ 'other.txt': new Uint8Array([65]) }))).toThrow(/no project.json/)
  })
})
