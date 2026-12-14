import { useEffect } from 'react'
import { useAssets } from '../assets/assets'
import { mixMusic } from '../audio/mix'
import type { Music } from '../model/schema'
import { useStory } from '../store'

/**
 * Plays the story's music while the preview plays, from the playhead. It plays
 * the same mix the MP4 export uses, so fades and looping match.
 */
export function useMusicPreview(active: boolean, music: Music | null, storySeconds: number): void {
  const track = useAssets((s) => (music ? s.audio[music.assetId] : undefined))

  useEffect(() => {
    if (!active || !music || !track) return
    let stopped = false
    let ctx: AudioContext | undefined
    mixMusic(track, music, storySeconds).then((mix) => {
      if (stopped) return
      ctx = new AudioContext()
      const source = ctx.createBufferSource()
      source.buffer = mix
      source.connect(ctx.destination)
      source.start(0, Math.min(useStory.getState().t, mix.duration))
    })
    return () => {
      stopped = true
      ctx?.close()
    }
  }, [active, music, track, storySeconds])
}
