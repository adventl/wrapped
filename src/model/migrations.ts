import { Project, SCHEMA_VERSION } from './schema'
import { gradient } from './templates'

/** Schema 5 backgrounds were just colours, spread evenly, and an angle. */
function fromV5(data: { slides: { background: { colors: string[]; angle: number } }[] }) {
  return {
    ...data,
    schemaVersion: 6,
    slides: data.slides.map((slide) => ({ ...slide, background: gradient(slide.background.colors, slide.background.angle) })),
  }
}

/**
 * Checks a project from storage or a file. Throws a readable error if it's not valid.
 * Projects from before keyframes (schema 4 and older) can’t be opened.
 */
export function loadProject(data: unknown): Project {
  if (typeof data !== 'object' || data === null) throw new Error('This is not a project.')
  const version = (data as { schemaVersion?: unknown }).schemaVersion
  if (typeof version === 'number' && version > SCHEMA_VERSION) throw new Error('This project was saved by a newer version of the app.')
  if (version === 5) data = fromV5(data as Parameters<typeof fromV5>[0])
  else if (version !== SCHEMA_VERSION) throw new Error('This project was made with an older version of the app and can’t be opened.')
  const result = Project.safeParse(data)
  if (!result.success) throw new Error(`This project file is damaged: ${result.error.issues[0]?.message ?? 'invalid'}.`)
  return result.data
}
