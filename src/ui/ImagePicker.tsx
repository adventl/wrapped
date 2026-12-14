import { useRef, useState } from 'react'
import { assetUrl, useAssets } from '../assets/assets'
import { importImage } from '../assets/importImage'

interface Props {
  assetId: string | null
  onChange: (assetId: string | null) => void
  /** Names the image for screen readers, for example "Image for item 2". */
  label: string
}

/** Picks an image from the device. It stays in the browser and is never uploaded. */
export function ImagePicker({ assetId, onChange, label }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Re-render once the image has been decoded, so the thumbnail appears.
  useAssets((s) => (assetId ? s.images[assetId] : undefined))
  const url = assetId ? assetUrl(assetId) : undefined

  const pick = async (file: File) => {
    setBusy(true)
    setError(null)
    try {
      onChange(await importImage(file))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="image-picker">
      {url ? <img src={url} alt="" className="thumb" /> : <span className="thumb empty" aria-hidden="true" />}
      <button type="button" onClick={() => input.current?.click()} disabled={busy} aria-label={`${assetId ? 'Change' : 'Choose'} ${label.toLowerCase()}`}>
        {busy ? 'Loading…' : assetId ? 'Change' : 'Choose image'}
      </button>
      {assetId && (
        <button type="button" onClick={() => onChange(null)} aria-label={`Remove ${label.toLowerCase()}`}>
          Remove
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) pick(file)
        }}
      />
      {error && (
        <small className="notice error" role="alert">
          {error}
        </small>
      )}
    </div>
  )
}
