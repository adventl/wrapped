import type { Project } from '../model/schema'

/** Ids of every asset the project uses. */
export function projectAssets(project: Project): string[] {
  const images = project.slides.flatMap((s) =>
    s.elements.flatMap((el) => {
      if (el.type === 'image') return el.assetId ? [el.assetId] : []
      if (el.type === 'carousel' || el.type === 'grid') return el.assetIds
      return []
    }),
  )
  const photos = project.slides.flatMap((s) => (s.background.photo ? [s.background.photo] : []))
  return [...images, ...photos, ...(project.music ? [project.music.assetId] : [])]
}
