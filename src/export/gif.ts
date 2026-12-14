import { applyPalette, GIFEncoder, quantize } from 'gifenc'
import { SIZES } from '../model/schema'
import { renderFrame } from '../render/renderFrame'
import { frameTimes, GIF_FPS, type Clip } from './clip'
import { yieldToUi, type JobControl } from './job'

/** Encodes the clip as an animated, looping GIF `width` pixels wide. No audio. */
export async function exportGif(clip: Clip, width: number, { onProgress, signal }: JobControl): Promise<Blob> {
  const full = SIZES[clip.project.size]
  const canvas = document.createElement('canvas')
  canvas.width = full.width
  canvas.height = full.height
  const ctx = canvas.getContext('2d')!

  // Each frame is drawn at full size, then scaled down, so text matches the other exports.
  const small = document.createElement('canvas')
  small.width = width
  small.height = Math.round((full.height * width) / full.width)
  const smallCtx = small.getContext('2d', { willReadFrequently: true })!
  smallCtx.imageSmoothingQuality = 'high'

  const gif = GIFEncoder()
  const times = frameTimes(clip, GIF_FPS)
  for (let i = 0; i < times.length; i++) {
    signal.throwIfAborted()
    renderFrame(ctx, clip.project, clip.theme, times[i], clip.render)
    smallCtx.drawImage(canvas, 0, 0, small.width, small.height)
    const { data } = smallCtx.getImageData(0, 0, small.width, small.height)
    const palette = quantize(data, 256)
    gif.writeFrame(applyPalette(data, palette), small.width, small.height, { palette, delay: 1000 / GIF_FPS })
    onProgress(i + 1, times.length)
    await yieldToUi()
  }
  gif.finish()
  return new Blob([gif.bytes() as BlobPart], { type: 'image/gif' })
}
