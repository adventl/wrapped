import { typeForFileName } from '../persist/projectFile'
import { addAsset } from './assets'

/** Stores an audio file from the device. Returns its asset id. Throws if the browser can't decode it. */
export async function importAudio(file: File): Promise<string> {
  // Some systems report M4A or WAV under other names (audio/x-m4a, audio/wave); store a standard type.
  const type = typeForFileName(file.name) ?? file.type
  if (!type.startsWith('audio/')) throw new Error(`${file.name} is not an audio file.`)
  try {
    return await addAsset(new Blob([file], { type }))
  } catch {
    throw new Error(`This browser can't play ${file.name}. Try an MP3 or M4A file.`)
  }
}
