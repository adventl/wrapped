import { useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useAssets } from '../assets/assets'
import { slideClip, storyClip } from '../export/clip'
import { renderPng } from '../export/png'
import { canExportMp4 } from '../export/support'
import { slideSpans } from '../render/timeline'
import { useStory } from '../store'
import { getTheme, loadThemeFonts } from '../themes'
import { timeLeft, useExportJob, type JobState } from './useExportJob'

/** The last frame of a slide, one 30 fps frame before the next slide starts. */
const FRAME = 1 / 30

export function ExportPanel() {
  const { project, selected } = useStory(useShallow((s) => ({ project: s.project, selected: s.selected })))
  const theme = getTheme(project.themeId)
  const sizeTag = project.size.replace(':', 'x')
  const span = slideSpans(project)[selected]
  const { job, error, run, cancel } = useExportJob()

  const [mp4, setMp4] = useState<'checking' | 'yes' | 'no'>('checking')
  useEffect(() => {
    let cancelled = false
    canExportMp4(project.size).then((ok) => !cancelled && setMp4(ok ? 'yes' : 'no'))
    return () => {
      cancelled = true
    }
  }, [project.size])

  // The encoder library is loaded on first use, to keep the first page load small.
  const exportStory = () =>
    run('Exporting the story as MP4', async (control) => {
      await loadThemeFonts(theme)
      const { exportMp4 } = await import('../export/mp4')
      return { blob: await exportMp4(storyClip(project, theme, useAssets.getState().images), control), filename: `story-${sizeTag}.mp4` }
    })

  const exportSlide = () =>
    run(`Exporting slide ${selected + 1} as MP4`, async (control) => {
      await loadThemeFonts(theme)
      const { exportMp4 } = await import('../export/mp4')
      return {
        blob: await exportMp4(slideClip(project, theme, selected, useAssets.getState().images), control),
        filename: `slide-${selected + 1}-${sizeTag}.mp4`,
      }
    })

  const exportFrame = (t: number, filename: string) =>
    run('Exporting PNG', async () => {
      await loadThemeFonts(theme)
      return { blob: await renderPng(project, theme, t, { isolated: true, images: useAssets.getState().images }), filename }
    })

  if (!span) return null
  const busy = job !== null

  return (
    <section className="export" aria-label="Export">
      <h2>Export</h2>
      <div className="controls">
        <button disabled={busy || mp4 !== 'yes'} onClick={exportStory}>
          Story (MP4)
        </button>
        <button disabled={busy || mp4 !== 'yes'} onClick={exportSlide}>
          Slide {selected + 1} (MP4)
        </button>
        <button disabled={busy} onClick={() => exportFrame(span.end - FRAME, `slide-${selected + 1}-${sizeTag}.png`)}>
          Slide {selected + 1} (PNG, final frame)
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
          26+. PNG export still works.
        </p>
      )}
      {error && (
        <p className="notice error" role="alert">
          Export failed: {error}
        </p>
      )}
      {job && <ProgressOverlay job={job} onCancel={cancel} />}
    </section>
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
