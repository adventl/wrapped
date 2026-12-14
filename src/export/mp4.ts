import { AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH } from 'mediabunny'
import { SIZES } from '../model/schema'
import { renderFrame } from '../render/renderFrame'
import { FPS, frameTimes, type Clip } from './clip'
import { yieldToUi, type JobControl } from './job'

/**
 * Encodes the clip as an H.264 MP4, with its music as AAC if it has any. Each frame is drawn with the same renderFrame
 * as the preview and streamed straight into the encoder, so no frames are buffered.
 */
export async function exportMp4(clip: Clip, { onProgress, signal }: JobControl): Promise<Blob> {
  const { width, height } = SIZES[clip.project.size]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!

  const target = new BufferTarget()
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target })
  const video = new CanvasSource(canvas, { codec: 'avc', quality: QUALITY_HIGH })
  output.addVideoTrack(video, { frameRate: FPS })
  const audio = clip.audio ? new AudioBufferSource({ codec: 'aac', quality: QUALITY_HIGH }) : null
  if (audio) output.addAudioTrack(audio)

  const times = frameTimes(clip, FPS)
  await output.start()
  try {
    // The music is short and already mixed, so it goes in whole; the muxer interleaves it with the video.
    if (audio && clip.audio) await audio.add(clip.audio)
    for (let i = 0; i < times.length; i++) {
      signal.throwIfAborted()
      renderFrame(ctx, clip.project, clip.theme, times[i], clip.render)
      await video.add(i / FPS, 1 / FPS)
      onProgress(i + 1, times.length)
      if (i % 5 === 0) await yieldToUi()
    }
    await output.finalize()
  } catch (error) {
    await output.cancel()
    throw error
  }
  return new Blob([target.buffer!], { type: 'video/mp4' })
}
