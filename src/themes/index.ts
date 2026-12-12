import { Theme } from './schema'

// Every JSON file in this folder is a theme, loaded and validated at build time.
const files = import.meta.glob<{ default: unknown }>('./*.json', { eager: true })

export const themes: Theme[] = Object.entries(files).map(([path, mod]) => {
  const result = Theme.safeParse(mod.default)
  if (!result.success) {
    throw new Error(`Invalid theme ${path}: ${result.error.message}`)
  }
  return result.data
})

export function getTheme(id: string): Theme {
  return themes.find((t) => t.id === id) ?? themes[0]
}

/** Fonts that canvas text needs; loaded before the first frame and before export. */
export async function loadThemeFonts(theme: Theme): Promise<void> {
  const { displayFamily, displayWeight, bodyFamily, bodyWeight, bodyStrongWeight } = theme.type
  await Promise.all([
    document.fonts.load(`${displayWeight} 100px "${displayFamily}"`),
    document.fonts.load(`${bodyWeight} 100px "${bodyFamily}"`),
    document.fonts.load(`${bodyStrongWeight} 100px "${bodyFamily}"`),
  ])
}
