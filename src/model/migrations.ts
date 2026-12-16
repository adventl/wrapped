import { Project, SCHEMA_VERSION } from './schema'

/**
 * Checks a project from storage or a file. Throws a readable error if it's not valid.
 * Projects from before the element-based editor (schema 3 and older) can't be opened.
 */
export function loadProject(data: unknown): Project {
  if (typeof data !== 'object' || data === null) throw new Error('This is not a project.')
  const version = (data as { schemaVersion?: unknown }).schemaVersion
  if (typeof version === 'number' && version > SCHEMA_VERSION) throw new Error('This project was saved by a newer version of the app.')
  if (version !== SCHEMA_VERSION) throw new Error('This project was made with an older version of the app and can’t be opened.')
  const result = Project.safeParse(data)
  if (!result.success) throw new Error(`This project file is damaged: ${result.error.issues[0]?.message ?? 'invalid'}.`)
  return result.data
}
