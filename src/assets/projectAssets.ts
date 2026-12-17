import type { Project } from '../model/schema'

/** Ids of every asset the project uses. */
export function projectAssets(project: Project): string[] {
  const images = project.slides.flatMap((s) =>
    s.elements.flatMap((el) => {
      return el.type === 'image' ? el.assetIds : []
    }),
  )
  const photos = project.slides.flatMap((s) => (s.background.photo ? [s.background.photo] : []))
  return [...images, ...photos, ...(project.music ? [project.music.assetId] : [])]
}
