import { addAsset } from './assets'

/** Imported images are downscaled to at most this many pixels on the long side, to save memory. */
export const MAX_IMAGE_SIDE = 2160
/**
 * Photos for a grid, carousel or slide are smaller still: a 4:5 photo the card's full width is 1080 × 1350.
 * This keeps 50 decoded photos to a few hundred MB.
 */
export const MAX_PHOTO_SIDE = 1350

/** The size that fits within max x max, keeping the aspect ratio and never upscaling. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** HEIC/HEIF is the iPhone photo format. Only Safari can decode it by itself. */
function isHeic(file: File): boolean {
  return /^image\/hei[cf]/.test(file.type) || /\.hei[cf]$/i.test(file.name)
}

/** Decodes an image. HEIC falls back to a decoder that is only downloaded the first time one is picked. */
async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file)
  } catch {
    if (isHeic(file)) {
      const { heicTo } = await import('heic-to')
      return heicTo({ blob: file, type: 'bitmap' }).catch(() => {
        throw new Error(`Can't read ${file.name} as an image.`)
      })
    }
    throw new Error(`Can't read ${file.name} as an image.`)
  }
}

/** Reads an image from the device, downscales it to `maxSide` if needed and stores it. Returns its asset id. HEIC is stored as JPEG. */
export async function importImage(file: File, maxSide = MAX_IMAGE_SIDE): Promise<string> {
  const bitmap = await decode(file)
  const size = fitWithin(bitmap.width, bitmap.height, maxSide)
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
