import { Accordion, Button, FileButton, Group, Input, Slider, Stack, Text } from '@mantine/core'
import { useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useAssets } from '../assets/assets'
import { importAudio } from '../assets/importAudio'
import { useStory } from '../store'

/** Background music for MP4 exports. The file is decoded in the browser and never uploaded. */
export function MusicPanel() {
  const { music, setMusic } = useStory(useShallow((s) => ({ music: s.project.music, setMusic: s.setMusic })))
  const track = useAssets((s) => (music ? s.audio[music.assetId] : undefined))
  // Clears the file input after each pick, so picking the same file again still works.
  const resetFile = useRef<() => void>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pick = async (file: File | null) => {
    resetFile.current?.()
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      const assetId = await importAudio(file)
      setMusic({ assetId, name: file.name, offset: 0, volume: music?.volume ?? 0.8 })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Accordion variant="separated">
      <Accordion.Item value="music">
        <Accordion.Control>Music {music ? `(${music.name})` : '(none)'}</Accordion.Control>
        <Accordion.Panel>
          <Stack>
            <Group gap="xs">
              <FileButton onChange={pick} accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg" resetRef={resetFile}>
                {(props) => (
                  <Button {...props} variant="default" disabled={busy}>
                    {busy ? 'Loading…' : music ? 'Change music' : 'Choose music'}
                  </Button>
                )}
              </FileButton>
              {music && (
                <Button variant="default" onClick={() => setMusic(null)}>
                  Remove
                </Button>
              )}
            </Group>
            {error && (
              <Text c="red" role="alert">
                {error}
              </Text>
            )}
            {music && (
              <>
                <Input.Wrapper
                  label={`Start at: ${music.offset.toFixed(1)} s`}
                  description={track && `The track is ${track.duration.toFixed(0)} s`}
                >
                  <Slider
                    thumbLabel="Start at"
                    label={null}
                    min={0}
                    max={Math.max(0, Math.floor((track?.duration ?? 0) - 1))}
                    step={0.5}
                    value={music.offset}
                    onChange={(offset) => setMusic({ ...music, offset })}
                  />
                </Input.Wrapper>
                <Input.Wrapper label={`Volume: ${Math.round(music.volume * 100)}%`}>
                  <Slider
                    thumbLabel="Volume"
                    label={null}
                    min={0}
                    max={1}
                    step={0.05}
                    value={music.volume}
                    onChange={(volume) => setMusic({ ...music, volume })}
                  />
                </Input.Wrapper>
                <Text size="sm" c="dimmed">
                  Fades in over 1 s and out over 2 s. It is trimmed to the story, or looped if shorter. Only MP4 exports
                  have sound.
                </Text>
              </>
            )}
            <Text size="sm" c="dimmed">
              Instagram may mute a video whose music you don't own the rights to. Your file stays on this device.
            </Text>
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  )
}
