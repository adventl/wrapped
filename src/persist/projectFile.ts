import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { loadProject } from '../model/migrations'
import type { Project } from '../model/schema'

/** File extension of a saved project: a ZIP holding project.json and an assets/ folder. */
export const PROJECT_EXTENSION = '.wrapped'

/** An image or audio file the project refers to by id. */
export interface AssetFile {
  id: string
  type: string
  bytes: Uint8Array
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/aac': 'aac',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
}
const TYPES = Object.fromEntries(Object.entries(EXTENSIONS).map(([type, ext]) => [ext, type]))

/** The media type for a file name's extension, if it's one the app stores. */
export function typeForFileName(name: string): string | undefined {
  return TYPES[name.split('.').pop()?.toLowerCase() ?? '']
}

export function encodeProjectFile(project: Project, assets: AssetFile[]): Uint8Array {
  const files: Record<string, Uint8Array> = { 'project.json': strToU8(JSON.stringify(project, null, 2)) }
  for (const a of assets) files[`assets/${a.id}.${EXTENSIONS[a.type] ?? 'bin'}`] = a.bytes
  // Images and audio are already compressed; only the JSON is worth deflating.
  return zipSync(files, { level: 0 })
}

/** Reads, migrates and validates a project file. Throws a readable error if it isn't one. */
export function decodeProjectFile(bytes: Uint8Array): { project: Project; assets: AssetFile[] } {
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes)
  } catch {
    throw new Error('This is not a project file.')
  }
  const json = files['project.json']
  if (!json) throw new Error('This file has no project.json.')
  let data: unknown
  try {
    data = JSON.parse(strFromU8(json))
  } catch {
    throw new Error('project.json is not valid JSON.')
  }
  const project = loadProject(data)

  const assets: AssetFile[] = []
  for (const [path, content] of Object.entries(files)) {
    const m = /^assets\/([\w-]+)\.(\w+)$/.exec(path)
    if (m) assets.push({ id: m[1], type: TYPES[m[2]] ?? 'application/octet-stream', bytes: content })
  }
  return { project, assets }
}
