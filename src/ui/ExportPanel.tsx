import { Alert, Button, Checkbox, Group, Modal, Popover, Progress, Select, Stack, Text, type FloatingPosition } from '@mantine/core'
import { useEffect, useState, type ReactElement } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useAssets } from '../assets/assets'
import { mixMusic } from '../audio/mix'
import { clipDuration, FPS, GIF_WIDTHS, slideClip, storyClip, type Clip } from '../export/clip'
import { renderPng } from '../export/png'
import { canEncodeAac, canExportMp4 } from '../export/support'
import type { Project } from '../model/schema'
import { slideSpans } from '../render/timeline'
import { useStory } from '../store'
import { drawNeeds, prepareToDraw } from '../render/elements'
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

/** The Export button (passed as children), with the export options in a popover. */
export function ExportPanel({ position, children }: { position: FloatingPosition; children: ReactElement }) {
  const { project, selected } = useStory(useShallow((s) => ({ project: s.project, selected: s.selected })))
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
  const slideClips = () => project.slides.map((_, i) => slideClip(project, i, images()))

  // The encoders are loaded on first use, to keep the first page load small.
  const exportStory = () =>
    run('Exporting the story as MP4', async (control) => {
      await prepareToDraw(drawNeeds(project.slides))
      const { exportMp4 } = await import('../export/mp4')
      const clip = await withMusic(storyClip(project, images()), project, aac)
      return { blob: await exportMp4(clip, control), filename: `story-${sizeTag}.mp4` }
    })

  const exportSlide = () =>
    run(`Exporting slide ${n} as MP4`, async (control) => {
      await prepareToDraw(drawNeeds(project.slides))
      const { exportMp4 } = await import('../export/mp4')
      const clip = slideClip(project, selected, images())
      const blob = await exportMp4(slideMusic ? await withMusic(clip, project, aac) : clip, control)
      return { blob, filename: `slide-${n}-${sizeTag}.mp4` }
    })

  const exportAllSlides = () =>
    run(`Exporting ${project.slides.length} slides as MP4s`, async (control) => {
      await prepareToDraw(drawNeeds(project.slides))
      const { exportSlidesZip } = await import('../export/slidesZip')
      const clips = slideMusic ? await Promise.all(slideClips().map((c) => withMusic(c, project, aac))) : slideClips()
      return { blob: await exportSlidesZip(clips, control), filename: `slides-${sizeTag}.zip` }
    })

  const exportGif = () =>
    run(`Exporting slide ${n} as GIF`, async (control) => {
      await prepareToDraw(drawNeeds(project.slides))
      const { exportGif } = await import('../export/gif')
      const blob = await exportGif(slideClip(project, selected, images()), gifWidth, control)
      return { blob, filename: `slide-${n}-${gifWidth}px.gif` }
    })

  const exportFrame = (t: number, filename: string) =>
    run('Exporting PNG', async () => {
      await prepareToDraw(drawNeeds(project.slides))
      return { blob: await renderPng(project, t, { isolated: true, images: images() }), filename }
    })

  const mp4Off = busy || mp4 !== 'yes'

  // The popover stays open while an export runs, so its result (Share, or an error) shows there when it finishes.
  return (
    <Popover position={position} width="min(380px, calc(100vw - 16px))" closeOnClickOutside={!busy} closeOnEscape={!busy}>
      <Popover.Target>{children}</Popover.Target>
      <Popover.Dropdown>
        <Stack component="section" aria-label="Export" align="center" gap="sm">
          <Group justify="center" gap="xs">
            <Button variant="default" disabled={mp4Off} onClick={exportStory}>
              Story (MP4)
            </Button>
            <Button variant="default" disabled={mp4Off} onClick={exportSlide}>
              Slide {n} (MP4)
            </Button>
            <Button variant="default" disabled={mp4Off} onClick={exportAllSlides}>
              Each slide (ZIP of MP4s)
            </Button>
          </Group>
          {project.music && (
            <Checkbox
              label="Music in single-slide videos"
              checked={slideMusic}
              onChange={(e) => setSlideMusic(e.currentTarget.checked)}
            />
          )}
          <Group justify="center" align="flex-end" gap="xs">
            <Button variant="default" disabled={busy} onClick={exportGif}>
              Slide {n} (GIF)
            </Button>
            <Select
              label="GIF width"
              // Inside the popover, so picking a width doesn't count as a click outside it.
              comboboxProps={{ withinPortal: false }}
              allowDeselect={false}
              value={gifWidth}
              onChange={(w) => w && setGifWidth(w)}
              data={GIF_WIDTHS.map((w) => ({ value: w, label: `${w} px${w === GIF_WIDTHS[0] ? ' (smaller file)' : ''}` }))}
            />
          </Group>
          <Group justify="center" gap="xs">
            <Button variant="default" disabled={busy} onClick={() => exportFrame(span.end - FRAME, `slide-${n}-${sizeTag}.png`)}>
              Slide {n} (PNG, final frame)
            </Button>
            <Button
              variant="default"
              disabled={busy}
              onClick={() => {
                const t = useStory.getState().t
                exportFrame(t, `frame-${t.toFixed(2)}s-${sizeTag}.png`)
              }}
            >
              Current frame (PNG)
            </Button>
          </Group>
          {mp4 === 'no' && (
            <Alert color="yellow" role="status">
              This browser can't encode MP4 video (H.264 through WebCodecs). Try a recent Chrome, Edge, Firefox or Safari
              26+. GIF and PNG export still work.
            </Alert>
          )}
          {project.music && aac === 'no' && mp4 === 'yes' && (
            <Alert color="yellow" role="status">
              This browser can't encode AAC audio, so MP4s will be exported without music.
            </Alert>
          )}
          {error && <Alert color="red">Export failed: {error}</Alert>}
          {result && !busy && <ShareButton result={result} />}
          {job && <ProgressOverlay job={job} onCancel={cancel} />}
        </Stack>
      </Popover.Dropdown>
    </Popover>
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
    <Button variant="default" onClick={() => navigator.share({ files: [file] }).catch(() => {})}>
      Share or save to Photos ({result.filename})
    </Button>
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
    <Modal
      opened
      onClose={() => {}}
      title={job.label}
      centered
      withCloseButton={false}
      closeOnClickOutside={false}
      closeOnEscape={false}
    >
      <Stack gap="sm">
        <Progress value={pct} aria-label="Export progress" />
        <Text c="dimmed">
          {pct}% · {timeLeft(job, now)}
        </Text>
        <Text c="dimmed">Keep this tab open until the export finishes.</Text>
        <Button variant="default" onClick={onCancel} data-autofocus>
          Cancel
        </Button>
      </Stack>
    </Modal>
  )
}
