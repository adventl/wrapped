import { useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useAssets } from '../assets/assets'
import { importAudio } from '../assets/importAudio'
import { useStory } from '../store'

/** Background music for MP4 exports. The file is decoded in the browser and never uploaded. */
export function MusicPanel() {
  const { music, setMusic } = useStory(useShallow((s) => ({ music: s.project.music, setMusic: s.setMusic })))
  const track = useAssets((s) => (music ? s.audio[music.assetId] : undefined))
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pick = async (file: File) => {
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
    <div className="cards">
      <details>
        <summary>Music {music ? `(${music.name})` : '(none)'}</summary>
        <div className="form">
          <div className="toolbar">
            <button type="button" onClick={() => input.current?.click()} disabled={busy}>
              {busy ? 'Loading…' : music ? 'Change music' : 'Choose music'}
            </button>
            {music && (
              <button type="button" onClick={() => setMusic(null)}>
                Remove
              </button>
            )}
            <input
              ref={input}
              type="file"
              accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) pick(file)
              }}
            />
          </div>
          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}
          {music && (
            <>
              <label>
                <span>
                  Start at: {music.offset.toFixed(1)} s{' '}
                  {track && <small>(track is {track.duration.toFixed(0)} s)</small>}
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, Math.floor((track?.duration ?? 0) - 1))}
                  step={0.5}
                  value={music.offset}
                  onChange={(e) => setMusic({ ...music, offset: e.target.valueAsNumber })}
                />
              </label>
              <label>
                Volume: {Math.round(music.volume * 100)}%
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={music.volume}
                  onChange={(e) => setMusic({ ...music, volume: e.target.valueAsNumber })}
                />
              </label>
              <small className="muted">
                Fades in over 1 s and out over 2 s. It is trimmed to the story, or looped if shorter. Only MP4 exports
                have sound.
              </small>
            </>
          )}
          <small className="muted">
            Instagram may mute a video whose music you don't own the rights to. Your file stays on this device.
          </small>
        </div>
      </details>
    </div>
  )
}
