import { SIZES, type SizeId } from '../model/schema'
import { SAMPLE_RATE } from '../audio/mix'
import { FPS } from './clip'

/**
 * Whether this browser can encode H.264 MP4 at the project's size, asked of
 * WebCodecs directly so the encoder library only loads when an export starts.
 */
export async function canExportMp4(size: SizeId): Promise<boolean> {
  if (typeof VideoEncoder === 'undefined') return false
  const { width, height } = SIZES[size]
  try {
    const { supported } = await VideoEncoder.isConfigSupported({
      codec: 'avc1.640028', // H.264 High profile, level 4.0: enough for 1080 x 1920 at 30 fps
      width,
      height,
      bitrate: 8_000_000,
      framerate: FPS,
    })
    return supported === true
  } catch {
    return false
  }
}

/** Whether this browser can encode AAC audio, for music in MP4 exports. */
export async function canEncodeAac(): Promise<boolean> {
  if (typeof AudioEncoder === 'undefined') return false
  try {
    const { supported } = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2', // AAC-LC
      sampleRate: SAMPLE_RATE,
      numberOfChannels: 2,
      bitrate: 192_000,
    })
    return supported === true
  } catch {
    return false
  }
}
