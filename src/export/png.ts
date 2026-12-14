import { SIZES, type Project } from '../model/schema'
import { renderFrame, type RenderOptions } from '../render/renderFrame'
import type { Theme } from '../themes/schema'

/** Renders the frame at time t at full resolution as a PNG. */
export async function renderPng(project: Project, theme: Theme, t: number, options: RenderOptions = {}): Promise<Blob> {
  const { width, height } = SIZES[project.size]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  renderFrame(canvas.getContext('2d')!, project, theme, t, options)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not encode the PNG.')
  return blob
}
