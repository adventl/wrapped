import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SIZES } from '../model/schema'
import { renderFrame } from '../render/renderFrame'
import { locate, slideSpans, storyDuration } from '../render/timeline'
import { useAssets } from '../assets/assets'
import { useStory } from '../store'
import { getTheme, loadThemeFonts } from '../themes'
import { useMusicPreview } from './useMusicPreview'

export function Preview() {
  const { project, selected, t, seek } = useStory()
  const theme = getTheme(project.themeId)
  const { width, height } = SIZES[project.size]
  const total = storyDuration(project)
  const span = slideSpans(project)[selected]
  // Plain numbers, so effects don't restart when the spans array is rebuilt each render.
  const slideStart = span?.start ?? 0
  const slideEnd = span?.end ?? total

  const images = useAssets((s) => s.images)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [playing, setPlaying] = useState(false)
  const [loopSlide, setLoopSlide] = useState(false)
  const [fontsLoadedFor, setFontsLoadedFor] = useState<string | null>(null)
  const fontsReady = fontsLoadedFor === theme.id
  // Music plays along with the whole story; looping one slide stays silent.
  useMusicPreview(playing && !loopSlide, project.music, total)

  useEffect(() => {
    let cancelled = false
    loadThemeFonts(theme).then(() => !cancelled && setFontsLoadedFor(theme.id))
    return () => {
      cancelled = true
    }
  }, [theme])

  // Playback: advance the playhead by real elapsed time each animation frame.
  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let raf = requestAnimationFrame(function tick(now) {
      const next = useStory.getState().t + (now - last) / 1000
      last = now
      if (loopSlide) {
        seek(next >= slideEnd ? slideStart : next)
      } else if (next >= total) {
        seek(total)
        setPlaying(false)
        return
      } else {
        seek(next)
      }
      raf = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(raf)
  }, [playing, loopSlide, slideStart, slideEnd, total, seek])

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    // Paused right at a slide's start (as after selecting it), show that slide's own
    // first frame rather than the previous slide it is about to transition from.
    const atStart = !playing && locate(project, t)?.local === 0
    if (ctx && fontsReady) renderFrame(ctx, project, theme, t, { images, isolated: atStart })
  }, [project, theme, t, width, height, fontsReady, images, playing])

  const togglePlay = () => {
    if (!playing && !loopSlide && t >= total) seek(0)
    setPlaying(!playing)
  }


  return (
    <section className="preview">
      <div className="stage" style={{ aspectRatio: `${width} / ${height}`, '--ratio': width / height } as CSSProperties}>
        <canvas ref={canvasRef} width={width} height={height} />
      </div>
      <div className="controls">
        <button onClick={togglePlay}>{playing ? 'Pause' : 'Play'}</button>
        <button onClick={() => seek(loopSlide ? slideStart : 0)}>Restart</button>
        <input
          type="range"
          aria-label="Scrub"
          min={0}
          max={total}
          step={0.01}
          value={t}
          onChange={(e) => {
            // Scrubbing pauses, so the music restarts in sync on the next Play.
            setPlaying(false)
            seek(e.target.valueAsNumber)
          }}
        />
        <span className="time">
          {t.toFixed(1)} / {total.toFixed(1)} s
        </span>
        <label className="check">
          <input type="checkbox" checked={loopSlide} onChange={(e) => setLoopSlide(e.target.checked)} />
          Loop slide {selected + 1}
        </label>
      </div>
    </section>
  )
}
