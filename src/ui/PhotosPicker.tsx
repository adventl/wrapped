import { ActionIcon, Avatar, Button, FileButton, Group, Indicator, Text } from '@mantine/core'
import { IconX } from '@tabler/icons-react'
import { useRef, useState } from 'react'
import { assetUrl, useAssets } from '../assets/assets'
import { importImage, MAX_PHOTO_SIDE } from '../assets/importImage'

interface Props {
  assetIds: string[]
  /** Most photos it can hold. */
  max: number
  onChange: (assetIds: string[]) => void
  /** The photo marked to stop on, if the layout has one. */
  stopOn?: string | null
  /** Given, tapping a photo marks it to stop on, and tapping it again clears it. */
  onStopOnChange?: (id: string | null) => void
}

/** Picks several images from the device, in order. They stay in the browser and are never uploaded. */
export function PhotosPicker({ assetIds, max, onChange, stopOn, onStopOnChange }: Props) {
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
      for (const file of files.slice(0, max - assetIds.length)) added.push(await importImage(file, MAX_PHOTO_SIDE))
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
            <Avatar
              src={assetUrl(id)}
              alt={`Photo ${i + 1}`}
              radius="sm"
              size={44}
              {...(onStopOnChange && {
                component: 'button',
                type: 'button',
                'aria-pressed': id === stopOn,
                'aria-label': `Stop on photo ${i + 1}`,
                onClick: () => onStopOnChange(id === stopOn ? null : id),
                style: { cursor: 'pointer', outline: id === stopOn ? '3px solid var(--mantine-primary-color-filled)' : undefined, outlineOffset: 2 },
              })}
            />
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
        {onStopOnChange && (stopOn && assetIds.includes(stopOn) ? '. Stops on the outlined photo; tap it again to keep moving.' : '. Tap a photo to stop on it.')}
      </Text>
      {error && (
        <Text size="sm" c="red" role="alert">
          {error}
        </Text>
      )}
    </>
  )
}
