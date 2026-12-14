import type { Music } from '../model/schema'

/** Music is decoded and mixed at this rate, which AAC encoders support everywhere. */
export const SAMPLE_RATE = 48_000
const CHANNELS = 2
export const FADE_IN_SECONDS = 1
export const FADE_OUT_SECONDS = 2

export async function decodeAudio(blob: Blob): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(CHANNELS, 1, SAMPLE_RATE)
  return ctx.decodeAudioData(await blob.arrayBuffer())
}

/** Gain over time, as [seconds, gain] points: a 1 s fade in and a 2 s fade out, shortened for very short clips. */
export function musicEnvelope(duration: number, volume: number): [number, number][] {
  const fadeIn = Math.min(FADE_IN_SECONDS, duration / 3)
  const fadeOut = Math.min(FADE_OUT_SECONDS, duration / 3)
  return [
    [0, 0],
    [fadeIn, volume],
    [duration - fadeOut, volume],
    [duration, 0],
  ]
}

/** The start offset, kept inside the track so there is always something to play. */
export function clampOffset(offset: number, trackSeconds: number): number {
  return Math.max(0, Math.min(offset, trackSeconds - 0.5))
}

/**
 * Renders the music for a clip of `duration` seconds: from the start offset,
 * trimmed to the clip, or looped (from the offset) if the track is shorter,
 * with volume and fades applied.
 */
export async function mixMusic(track: AudioBuffer, music: Music, duration: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(CHANNELS, Math.ceil(duration * SAMPLE_RATE), SAMPLE_RATE)
  const offset = clampOffset(music.offset, track.duration)
  const source = ctx.createBufferSource()
  source.buffer = track
  source.loop = true
  source.loopStart = offset
  source.loopEnd = track.duration

  const gain = ctx.createGain()
  const [first, ...rest] = musicEnvelope(duration, music.volume)
  gain.gain.setValueAtTime(first[1], first[0])
  for (const [t, v] of rest) gain.gain.linearRampToValueAtTime(v, t)

  source.connect(gain).connect(ctx.destination)
  source.start(0, offset)
  return ctx.startRendering()
}
