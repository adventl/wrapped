import { Project, SCHEMA_VERSION } from './schema'

type Raw = Record<string, unknown>

/**
 * Upgrades a project saved by an older version of the app, one schema version
 * at a time. The key is the version a step upgrades from.
 */
const steps: Record<number, (p: Raw) => Raw> = {
  // v2 added the optional intro and outro cards, images on Metric slides, and music.
  1: (p) => ({
    ...p,
    schemaVersion: 2,
    slides: (p.slides as Raw[]).map((s) => ({ ...s, image: null })),
    intro: { enabled: false, title: '', subtitle: '', handle: '', year: '' },
    outro: { enabled: false, line: '', handle: '' },
    music: null,
  }),
  // v3 added dragged element positions on every card.
  2: (p) => ({
    ...p,
    schemaVersion: 3,
    slides: (p.slides as Raw[]).map((s) => ({ ...s, offsets: {} })),
    intro: { ...(p.intro as Raw), offsets: {} },
    outro: { ...(p.outro as Raw), offsets: {} },
  }),
}

/** Migrates and validates a project from storage or a file. Throws a readable error if it's not valid. */
export function loadProject(data: unknown): Project {
  if (typeof data !== 'object' || data === null) throw new Error('This is not a project.')
  let p = data as Raw
  let version = typeof p.schemaVersion === 'number' ? p.schemaVersion : 0
  if (version > SCHEMA_VERSION) throw new Error('This project was saved by a newer version of the app.')
  while (version < SCHEMA_VERSION) {
    const step = steps[version]
    if (!step) throw new Error(`Projects of schema version ${version} can't be opened.`)
    p = step(p)
    version = p.schemaVersion as number
  }
  const result = Project.safeParse(p)
  if (!result.success) throw new Error(`This project file is damaged: ${result.error.issues[0]?.message ?? 'invalid'}.`)
  return result.data
}
