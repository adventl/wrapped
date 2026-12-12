import { SIZES, type Project } from '../model/schema'
import { renderFrame } from '../render/renderFrame'
import type { Theme } from '../themes/schema'

/** Renders the frame at time t at full resolution and downloads it as a PNG. */
export async function exportPng(project: Project, theme: Theme, t: number, filename: string): Promise<void> {
  const { width, height } = SIZES[project.size]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  renderFrame(canvas.getContext('2d')!, project, theme, t)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not encode the PNG.')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
