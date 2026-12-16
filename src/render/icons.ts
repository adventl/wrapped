import type { Slide } from '../model/schema'

/** Each Tabler icon as SVG nodes on a 24 px grid; the outline set only has paths. */
type IconNodes = Record<string, [tag: string, attrs: { d: string }][]>

let nodes: IconNodes | null = null
let loading: Promise<IconNodes> | null = null
const paths = new Map<string, Path2D[]>()

/** Loads the Tabler icon set (a separate download, made only once an icon is used). */
export function loadIcons(): Promise<IconNodes> {
  loading ??= import('@tabler/icons/tabler-nodes-outline.json').then((m) => (nodes = m.default as unknown as IconNodes))
  return loading
}

export function usesIcons(slides: Slide[]): boolean {
  return slides.some((s) => s.elements.some((el) => el.type === 'icon' && el.source === 'tabler'))
}

/**
 * The names to offer in the picker. Brand logos are left out, so a story (and a
 * public copy of the app) never carries other companies' trademarks.
 */
export function iconNames(all: IconNodes): string[] {
  return Object.keys(all).filter((name) => !name.startsWith('brand-'))
}

/** The icon's paths on a 24 px grid, or null if the set isn't loaded yet or has no such icon. */
export function iconPaths(name: string): Path2D[] | null {
  const cached = paths.get(name)
  if (cached) return cached
  const icon = nodes?.[name]
  if (!icon) return null
  const made = icon.map(([, attrs]) => new Path2D(attrs.d))
  paths.set(name, made)
  return made
}
