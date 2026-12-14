import { zipSync } from 'fflate'
import { FPS, frameTimes, type Clip } from './clip'
import type { JobControl } from './job'
import { exportMp4 } from './mp4'

/** Encodes each clip as its own MP4 and bundles them in one ZIP, named slide-1.mp4, slide-2.mp4, ... */
export async function exportSlidesZip(clips: Clip[], { onProgress, signal }: JobControl): Promise<Blob> {
  const total = clips.reduce((n, c) => n + frameTimes(c, FPS).length, 0)
  const files: Record<string, Uint8Array> = {}
  let done = 0
  for (const [i, clip] of clips.entries()) {
    const before = done
    const mp4 = await exportMp4(clip, { signal, onProgress: (d) => onProgress(before + d, total) })
    files[`slide-${i + 1}.mp4`] = new Uint8Array(await mp4.arrayBuffer())
    done += frameTimes(clip, FPS).length
  }
  // MP4s are already compressed; store them as they are.
  return new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: 'application/zip' })
}
