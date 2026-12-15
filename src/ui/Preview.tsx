import { Button, Card, Center, Checkbox, Divider, Group, ScrollArea, Slider, Stack, Text } from '@mantine/core'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { FPS } from '../export/clip'
import { SIZES, type Offsets } from '../model/schema'
import { safeArea, safeHeight, safeWidth, type Hit } from '../render/context'
import { renderFrame, segmentCard } from '../render/renderFrame'
import { locate, slideSpans, storyDuration, type Segment } from '../render/timeline'
import { useAssets } from '../assets/assets'
import { useStory } from '../store'
import { getTheme } from '../themes'
import { PanelTitle } from './PanelTitle'
import { useMusicPreview } from './useMusicPreview'
import { useThemeFonts } from './useThemeFonts'

/** Saves the dragged positions of the card a segment shows (one undo step per drag, see store.ts). */
function setOffsets(segment: Segment, offsets: Offsets): void {
  const { project, setIntro, setOutro, updateSlide } = useStory.getState()
  if (segment.kind === 'intro') setIntro({ offsets })
  else if (segment.kind === 'outro') setOutro({ offsets })
  else updateSlide(project.slides[segment.index].id, { offsets })
}

interface Drag {
  segment: Segment
  key: string
  /** Pointer position where the drag started, in canvas px. */
  from: { x: number; y: number }
  /** The element's offset when the drag started, as stored (fractions of the safe area). */
  start: { x: number; y: number }
}

/** The middle column: the canvas preview, with the player pinned to the bottom. */
export function Preview() {
  const { project, selected, t, seek } = useStory()
  const theme = getTheme(project.themeId)
  const { width, height } = SIZES[project.size]
  const total = storyDuration(project)
  const span = slideSpans(project)[selected]
  // Plain numbers, so effects don't restart when the spans array is rebuilt each render.
  const slideStart = span?.start ?? 0
  // The slide's last frame; its end is the next slide's first frame.
  const slideLast = (span?.end ?? total) - 1 / FPS
  // The player covers only the selected slide.
  const shown = Math.min(Math.max(t, slideStart), slideLast)

  const images = useAssets((s) => s.images)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  /** Draggable elements in the frame on screen, in drawing order. */
  const hitsRef = useRef<Hit[]>([])
  const dragRef = useRef<Drag | null>(null)
  const segment = locate(project, t)?.segment
  // Offsets are stored as fractions of the safe area.
  const area = { width, height, safe: safeArea(project.size) }
  const areaW = safeWidth(area)
  const areaH = safeHeight(area)
  const moved = segment ? Object.keys(segmentCard(project, segment).offsets).length > 0 : false
  const [playing, setPlaying] = useState(false)
  const [loopSlide, setLoopSlide] = useState(false)
  const fontsReady = useThemeFonts(theme)
  // Music plays from the playhead, as in the story; looping one slide stays silent.
  useMusicPreview(playing && !loopSlide, project.music, total)

  // Playback: advance the playhead by real elapsed time each animation frame.
  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let raf = requestAnimationFrame(function tick(now) {
      const next = useStory.getState().t + (now - last) / 1000
      last = now
      if (next < slideLast) {
        seek(next)
      } else if (loopSlide) {
        seek(slideStart)
      } else {
        seek(slideLast)
        setPlaying(false)
        return
      }
      raf = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(raf)
  }, [playing, loopSlide, slideStart, slideLast, seek])

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    // Paused right at a slide's start (as after selecting it), show that slide's own
    // first frame rather than the previous slide it is about to transition from.
    const atStart = !playing && locate(project, t)?.local === 0
    if (!ctx || !fontsReady) return
    const hits: Hit[] = []
    renderFrame(ctx, project, theme, t, { images, isolated: atStart, hits })
    hitsRef.current = hits
  }, [project, theme, t, width, height, fontsReady, images, playing])

  /** The pointer's position in canvas px. */
  const canvasPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * width) / r.width, y: ((e.clientY - r.top) * height) / r.height }
  }

  /** The topmost draggable element under the pointer. */
  const hitAt = (p: { x: number; y: number }) =>
    [...hitsRef.current].reverse().find((h) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h)

  const startDrag = (e: PointerEvent<HTMLCanvasElement>) => {
    const from = canvasPoint(e)
    const hit = hitAt(from)
    if (!hit || !segment) return
    setPlaying(false)
    e.currentTarget.setPointerCapture(e.pointerId)
    // Start from where the element is drawn, so a drag never starts with a dead zone after it hit the safe area's edge.
    dragRef.current = { segment, key: hit.key, from, start: { x: hit.dx / areaW, y: hit.dy / areaH } }
  }

  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = canvasPoint(e)
    const d = dragRef.current
    e.currentTarget.style.cursor = d ? 'grabbing' : hitAt(p) ? 'grab' : ''
    if (!d) return
    const card = segmentCard(useStory.getState().project, d.segment)
    const offset = { x: d.start.x + (p.x - d.from.x) / areaW, y: d.start.y + (p.y - d.from.y) / areaH }
    setOffsets(d.segment, { ...card.offsets, [d.key]: offset })
  }

  const endDrag = () => {
    dragRef.current = null
  }

  const togglePlay = () => {
    if (!playing && (t < slideStart || t >= slideLast)) seek(slideStart)
    setPlaying(!playing)
  }

  return (
    <Card component="section" withBorder radius="md" className="panel card-preview" aria-labelledby="card-preview-heading">
      <ScrollArea className="panel-scroll" offsetScrollbars="present">
        <Stack>
          <PanelTitle id="card-preview-heading">Card Preview</PanelTitle>
          <Center>
            <div className="stage" style={{ aspectRatio: `${width} / ${height}`, '--ratio': width / height } as CSSProperties}>
              <canvas
                ref={canvasRef}
                width={width}
                height={height}
                onPointerDown={startDrag}
                onPointerMove={drag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              />
            </div>
          </Center>
        </Stack>
      </ScrollArea>
      <Divider />
      <Group justify="center" gap="xs">
        <Button variant="default" onClick={togglePlay}>
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button variant="default" onClick={() => seek(slideStart)}>
          Restart
        </Button>
        <Button variant="default" disabled={!moved} onClick={() => segment && setOffsets(segment, {})}>
          Reset positions
        </Button>
        <Slider
          thumbLabel="Scrub"
          label={null}
          min={slideStart}
          max={slideLast}
          step={0.01}
          value={shown}
          onChange={(value) => {
            // Scrubbing pauses, so the music restarts in sync on the next Play.
            setPlaying(false)
            seek(value)
          }}
          style={{ flex: '1 1 160px' }}
        />
        <Text miw={90} ta="center" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {(shown - slideStart).toFixed(1)} / {(slideLast - slideStart).toFixed(1)} s
        </Text>
        <Checkbox
          label={`Loop slide ${selected + 1}`}
          checked={loopSlide}
          onChange={(e) => setLoopSlide(e.currentTarget.checked)}
        />
      </Group>
    </Card>
  )
}
