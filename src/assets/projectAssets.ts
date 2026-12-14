import type { Project } from '../model/schema'
import { slideModule } from '../slides/registry'

/** Ids of every asset the project uses. */
export function projectAssets(project: Project): string[] {
  return [...project.slides.flatMap((s) => slideModule(s).assets(s)), ...(project.music ? [project.music.assetId] : [])]
}
