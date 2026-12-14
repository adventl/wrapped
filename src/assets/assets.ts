import { del, get, keys, set } from 'idb-keyval'
import { create } from 'zustand'
import { decodeAudio } from '../audio/mix'
import type { AssetFile } from '../persist/projectFile'

/**
 * Images and audio live outside the project JSON, as blobs referenced by id,
 * so the project stays small and fast to autosave. Blobs are kept in IndexedDB;
 * decoded copies are kept in memory for drawing.
 */
interface AssetState {
  images: Record<string, ImageBitmap>
  audio: Record<string, AudioBuffer>
}

export const useAssets = create<AssetState>(() => ({ images: {}, audio: {} }))

const blobs = new Map<string, Blob>()
const urls = new Map<string, string>()
const KEY_PREFIX = 'asset:'

async function decode(id: string, blob: Blob): Promise<void> {
  if (blob.type.startsWith('image/')) {
    const bitmap = await createImageBitmap(blob)
    useAssets.setState((s) => ({ images: { ...s.images, [id]: bitmap } }))
  } else if (blob.type.startsWith('audio/')) {
    const buffer = await decodeAudio(blob)
    useAssets.setState((s) => ({ audio: { ...s.audio, [id]: buffer } }))
  }
}

/** Adds a blob under the given id, saves it to IndexedDB and decodes it. */
export async function putAsset(id: string, blob: Blob): Promise<void> {
  blobs.set(id, blob)
  await set(KEY_PREFIX + id, blob)
  await decode(id, blob)
}

export async function addAsset(blob: Blob): Promise<string> {
  const id = crypto.randomUUID()
  await putAsset(id, blob)
  return id
}

/** Loads the given assets from IndexedDB, if they aren't loaded already. Missing ones are skipped. */
export async function loadAssets(ids: string[]): Promise<void> {
  await Promise.all(
    ids
      .filter((id) => !blobs.has(id))
      .map(async (id) => {
        const blob = await get<Blob>(KEY_PREFIX + id)
        if (!blob) return
        blobs.set(id, blob)
        await decode(id, blob)
      }),
  )
}

/** Deletes stored assets that the project no longer uses. Run at startup, so undo never loses an image. */
export async function pruneAssets(keep: string[]): Promise<void> {
  const used = new Set(keep)
  const stored = (await keys()).filter((k): k is string => typeof k === 'string' && k.startsWith(KEY_PREFIX))
  await Promise.all(stored.filter((k) => !used.has(k.slice(KEY_PREFIX.length))).map((k) => del(k)))
}

/** The assets' bytes, for saving a project file. */
export async function assetFiles(ids: string[]): Promise<AssetFile[]> {
  const files: AssetFile[] = []
  for (const id of new Set(ids)) {
    const blob = blobs.get(id)
    if (blob) files.push({ id, type: blob.type, bytes: new Uint8Array(await blob.arrayBuffer()) })
  }
  return files
}

/** An object URL for showing the asset in the editor (thumbnails). */
export function assetUrl(id: string): string | undefined {
  const blob = blobs.get(id)
  if (!blob) return undefined
  let url = urls.get(id)
  if (!url) {
    url = URL.createObjectURL(blob)
    urls.set(id, url)
  }
  return url
}
