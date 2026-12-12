import { useEffect, useRef, useState } from 'react'
import { exportPng } from '../export/png'
import { SIZES } from '../model/schema'
import { renderFrame } from '../render/renderFrame'
import { slideSpans, storyDuration } from '../render/timeline'
import { useStory } from '../store'
import { getTheme, loadThemeFonts } from '../themes'

/** The last frame of a slide, one 30 fps frame before the next slide starts. */
const FRAME = 1 / 30

export function Preview() {
  const { project, selected, t, seek } = useStory()
  const theme = getTheme(project.themeId)
  const { width, height } = SIZES[project.size]
  const total = storyDuration(project)
  const span = slideSpans(project)[selected]
  // Plain numbers, so effects don't restart when the spans array is rebuilt each render.
  const slideStart = span?.start ?? 0
  const slideEnd = span?.end ?? total

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [playing, setPlaying] = useState(false)
  const [loopSlide, setLoopSlide] = useState(false)
  const [fontsLoadedFor, setFontsLoadedFor] = useState<string | null>(null)
  const fontsReady = fontsLoadedFor === theme.id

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
    if (ctx && fontsReady) renderFrame(ctx, project, theme, t)
  }, [project, theme, t, width, height, fontsReady])

  const togglePlay = () => {
    if (!playing && !loopSlide && t >= total) seek(0)
    setPlaying(!playing)
  }

  const sizeTag = project.size.replace(':', 'x')

  return (
    <section className="preview">
      <div className="stage" style={{ aspectRatio: `${width} / ${height}` }}>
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
          onChange={(e) => seek(e.target.valueAsNumber)}
        />
        <span className="time">
          {t.toFixed(1)} / {total.toFixed(1)} s
        </span>
        <label className="check">
          <input type="checkbox" checked={loopSlide} onChange={(e) => setLoopSlide(e.target.checked)} />
          Loop slide {selected + 1}
        </label>
      </div>
      {span && (
        <div className="controls">
          <button onClick={() => exportPng(project, theme, span.end - FRAME, `slide-${selected + 1}-${sizeTag}.png`)}>
            Download PNG (slide {selected + 1}, final frame)
          </button>
          <button onClick={() => exportPng(project, theme, t, `frame-${t.toFixed(2)}s-${sizeTag}.png`)}>
            Download PNG (current frame)
          </button>
        </div>
      )}
    </section>
  )
}
