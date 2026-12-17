import { ActionIcon, Avatar, Button, FileButton, Group, Indicator, Text } from '@mantine/core'
import { IconX } from '@tabler/icons-react'
import { useRef, useState } from 'react'
import { assetUrl, useAssets } from '../assets/assets'
import { importImage } from '../assets/importImage'

interface Props {
  assetIds: string[]
  /** Most photos it can hold. */
  max: number
  onChange: (assetIds: string[]) => void
}

/** Picks several images from the device, in order. They stay in the browser and are never uploaded. */
export function PhotosPicker({ assetIds, max, onChange }: Props) {
  // Clears the file input after each pick, so picking the same files again still works.
  const resetFile = useRef<() => void>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Re-render once the images have been decoded, so the thumbnails appear.
  useAssets((s) => assetIds.filter((id) => s.images[id]).length)

  const add = async (files: File[]) => {
    resetFile.current?.()
    setBusy(true)
    setError(null)
    try {
      const added: string[] = []
      for (const file of files.slice(0, max - assetIds.length)) added.push(await importImage(file))
      onChange([...assetIds, ...added])
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Group gap="xs">
        {assetIds.map((id, i) => (
          <Indicator
            key={`${id}-${i}`}
            size={20}
            offset={4}
            label={
              <ActionIcon size={18} radius="xl" variant="filled" color="gray" onClick={() => onChange(assetIds.filter((_, j) => j !== i))} aria-label={`Remove photo ${i + 1}`}>
                <IconX size={12} />
              </ActionIcon>
            }
            styles={{ indicator: { padding: 0 } }}
          >
            <Avatar src={assetUrl(id)} alt={`Photo ${i + 1}`} radius="sm" size={44} />
          </Indicator>
        ))}
        <FileButton onChange={add} accept="image/*,.heic,.heif" multiple resetRef={resetFile}>
          {(props) => (
            <Button {...props} variant="default" disabled={busy || assetIds.length >= max}>
              {busy ? 'Loading…' : 'Add photos'}
            </Button>
          )}
        </FileButton>
      </Group>
      <Text size="xs" c="dimmed">
        {assetIds.length} of {max} photos
      </Text>
      {error && (
        <Text size="sm" c="red" role="alert">
          {error}
        </Text>
      )}
    </>
  )
}
