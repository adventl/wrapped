import { Avatar, Button, FileButton, Group, Text } from '@mantine/core'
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
  // Clears the file input after each pick, so picking the same file again still works.
  const resetFile = useRef<() => void>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Re-render once the image has been decoded, so the thumbnail appears.
  useAssets((s) => (assetId ? s.images[assetId] : undefined))
  const url = assetId ? assetUrl(assetId) : undefined

  const pick = async (file: File | null) => {
    resetFile.current?.()
    if (!file) return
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
    <Group gap="xs">
      <Avatar src={url} alt="" radius="sm" size={44} aria-hidden="true" />
      <FileButton onChange={pick} accept="image/*,.heic,.heif" resetRef={resetFile}>
        {(props) => (
          <Button {...props} variant="default" disabled={busy} aria-label={`${assetId ? 'Change' : 'Choose'} ${label.toLowerCase()}`}>
            {busy ? 'Loading…' : assetId ? 'Change' : 'Choose image'}
          </Button>
        )}
      </FileButton>
      {assetId && (
        <Button variant="default" onClick={() => onChange(null)} aria-label={`Remove ${label.toLowerCase()}`}>
          Remove
        </Button>
      )}
      {error && (
        <Text size="sm" c="red" role="alert">
          {error}
        </Text>
      )}
    </Group>
  )
}
