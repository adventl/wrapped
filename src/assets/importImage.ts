import { addAsset } from './assets'

/** Imported images are downscaled to at most this many pixels on the long side, to save memory. */
export const MAX_IMAGE_SIDE = 2160

/** The size that fits within max x max, keeping the aspect ratio and never upscaling. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** Reads an image from the device, downscales it if needed and stores it. Returns its asset id. */
export async function importImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error(`Can't read ${file.name} as an image.`)
  })
  const size = fitWithin(bitmap.width, bitmap.height, MAX_IMAGE_SIDE)
  const keepsOriginal = size.width === bitmap.width && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
  if (keepsOriginal) {
    bitmap.close()
    return addAsset(file)
  }
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, size.width, size.height)
  bitmap.close()
  const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9))
  if (!blob) throw new Error(`Can't convert ${file.name}.`)
  return addAsset(blob)
}
