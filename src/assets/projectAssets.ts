import type { Project } from '../model/schema'

/** Ids of every asset the project uses. */
export function projectAssets(project: Project): string[] {
  return project.music ? [project.music.assetId] : []
}
