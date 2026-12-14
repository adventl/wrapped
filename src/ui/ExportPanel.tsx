import { useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useAssets } from '../assets/assets'
import { mixMusic } from '../audio/mix'
import { clipDuration, FPS, GIF_WIDTHS, slideClip, storyClip, type Clip } from '../export/clip'
import { renderPng } from '../export/png'
import { canEncodeAac, canExportMp4 } from '../export/support'
import type { Project } from '../model/schema'
import { slideSpans } from '../render/timeline'
import { useStory } from '../store'
import { getTheme, loadThemeFonts } from '../themes'
import { timeLeft, useExportJob, type ExportResult, type JobState } from './useExportJob'

/** The last frame of a slide, one video frame before the next slide starts. */
const FRAME = 1 / FPS

type Support = 'checking' | 'yes' | 'no'

/** Mixes the project's music into the clip, if it has music and this browser can encode it. */
async function withMusic(clip: Clip, project: Project, aac: Support): Promise<Clip> {
  const track = project.music && useAssets.getState().audio[project.music.assetId]
  if (!project.music || !track || aac !== 'yes') return clip
  return { ...clip, audio: await mixMusic(track, project.music, clipDuration(clip)) }
}

export function ExportPanel() {
  const { project, selected } = useStory(useShallow((s) => ({ project: s.project, selected: s.selected })))
  const theme = getTheme(project.themeId)
  const sizeTag = project.size.replace(':', 'x')
  const span = slideSpans(project)[selected]
  const { job, error, result, run, cancel } = useExportJob()
  const [slideMusic, setSlideMusic] = useState(false)
  const [gifWidth, setGifWidth] = useState<number>(GIF_WIDTHS[0])

  const [mp4, setMp4] = useState<Support>('checking')
  const [aac, setAac] = useState<Support>('checking')
  useEffect(() => {
    let cancelled = false
    canExportMp4(project.size).then((ok) => !cancelled && setMp4(ok ? 'yes' : 'no'))
    return () => {
      cancelled = true
    }
  }, [project.size])
  useEffect(() => {
    canEncodeAac().then((ok) => setAac(ok ? 'yes' : 'no'))
  }, [])

  if (!span) return null
  const busy = job !== null
  const n = selected + 1
  const images = () => useAssets.getState().images
  const slideClips = () => project.slides.map((_, i) => slideClip(project, theme, i, images()))

  // The encoders are loaded on first use, to keep the first page load small.
  const exportStory = () =>
    run('Exporting the story as MP4', async (control) => {
      await loadThemeFonts(theme)
      const { exportMp4 } = await import('../export/mp4')
      const clip = await withMusic(storyClip(project, theme, images()), project, aac)
      return { blob: await exportMp4(clip, control), filename: `story-${sizeTag}.mp4` }
    })

  const exportSlide = () =>
    run(`Exporting slide ${n} as MP4`, async (control) => {
      await loadThemeFonts(theme)
      const { exportMp4 } = await import('../export/mp4')
      const clip = slideClip(project, theme, selected, images())
      const blob = await exportMp4(slideMusic ? await withMusic(clip, project, aac) : clip, control)
      return { blob, filename: `slide-${n}-${sizeTag}.mp4` }
    })

  const exportAllSlides = () =>
    run(`Exporting ${project.slides.length} slides as MP4s`, async (control) => {
      await loadThemeFonts(theme)
      const { exportSlidesZip } = await import('../export/slidesZip')
      const clips = slideMusic ? await Promise.all(slideClips().map((c) => withMusic(c, project, aac))) : slideClips()
      return { blob: await exportSlidesZip(clips, control), filename: `slides-${sizeTag}.zip` }
    })

  const exportGif = () =>
    run(`Exporting slide ${n} as GIF`, async (control) => {
      await loadThemeFonts(theme)
      const { exportGif } = await import('../export/gif')
      const blob = await exportGif(slideClip(project, theme, selected, images()), gifWidth, control)
      return { blob, filename: `slide-${n}-${gifWidth}px.gif` }
    })

  const exportFrame = (t: number, filename: string) =>
    run('Exporting PNG', async () => {
      await loadThemeFonts(theme)
      return { blob: await renderPng(project, theme, t, { isolated: true, images: images() }), filename }
    })

  const mp4Off = busy || mp4 !== 'yes'

  return (
    <section className="export" aria-label="Export">
      <h2>Export</h2>
      <div className="controls">
        <button disabled={mp4Off} onClick={exportStory}>
          Story (MP4)
        </button>
        <button disabled={mp4Off} onClick={exportSlide}>
          Slide {n} (MP4)
        </button>
        <button disabled={mp4Off} onClick={exportAllSlides}>
          Each slide (ZIP of MP4s)
        </button>
      </div>
      {project.music && (
        <label className="check">
          <input type="checkbox" checked={slideMusic} onChange={(e) => setSlideMusic(e.target.checked)} />
          Music in single-slide videos
        </label>
      )}
      <div className="controls">
        <button disabled={busy} onClick={exportGif}>
          Slide {n} (GIF)
        </button>
        <label className="check">
          GIF width
          <select value={gifWidth} onChange={(e) => setGifWidth(Number(e.target.value))}>
            {GIF_WIDTHS.map((w) => (
              <option key={w} value={w}>
                {w} px{w === GIF_WIDTHS[0] ? ' (smaller file)' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="controls">
        <button disabled={busy} onClick={() => exportFrame(span.end - FRAME, `slide-${n}-${sizeTag}.png`)}>
          Slide {n} (PNG, final frame)
        </button>
        <button
          disabled={busy}
          onClick={() => {
            const t = useStory.getState().t
            exportFrame(t, `frame-${t.toFixed(2)}s-${sizeTag}.png`)
          }}
        >
          Current frame (PNG)
        </button>
      </div>
      {mp4 === 'no' && (
        <p className="notice" role="status">
          This browser can't encode MP4 video (H.264 through WebCodecs). Try a recent Chrome, Edge, Firefox or Safari
          26+. GIF and PNG export still work.
        </p>
      )}
      {project.music && aac === 'no' && mp4 === 'yes' && (
        <p className="notice" role="status">
          This browser can't encode AAC audio, so MP4s will be exported without music.
        </p>
      )}
      {error && (
        <p className="notice error" role="alert">
          Export failed: {error}
        </p>
      )}
      {result && !busy && <ShareButton result={result} />}
      {job && <ProgressOverlay job={job} onCancel={cancel} />}
    </section>
  )
}

/**
 * Downloads land in Files on iPhone; the share sheet can save videos and
 * images to Photos. Shown wherever the browser can share files.
 */
function ShareButton({ result }: { result: ExportResult }) {
  const file = new File([result.blob], result.filename, { type: result.blob.type })
  if (!navigator.canShare?.({ files: [file] })) return null
  return (
    <button onClick={() => navigator.share({ files: [file] }).catch(() => {})}>
      Share or save to Photos ({result.filename})
    </button>
  )
}

function ProgressOverlay({ job, onCancel }: { job: JobState; onCancel: () => void }) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    const id = setInterval(() => setNow(performance.now()), 500)
    return () => clearInterval(id)
  }, [])
  const pct = Math.round((job.done / job.total) * 100)

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="job-label">
      <div className="overlay-card">
        <p id="job-label">{job.label}</p>
        <progress max={job.total} value={job.done} aria-label="Export progress" />
        <p className="muted">
          {pct}% · {timeLeft(job, now)}
        </p>
        <p className="muted">Keep this tab open until the export finishes.</p>
        <button onClick={onCancel} autoFocus>
          Cancel
        </button>
      </div>
    </div>
  )
}
