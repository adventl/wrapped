import { Button, Card, Center, Checkbox, Divider, Group, Slider, Text } from '@mantine/core'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { SIZES } from '../model/schema'
import { safeArea, safeHeight, safeWidth, type Hit } from '../render/context'
import { renderFrame } from '../render/renderFrame'
import { keyframeTimes, snap, SNAP_PX } from '../render/keyframes'
import { locate, storyDuration } from '../render/timeline'
import { useAssets } from '../assets/assets'
import { slideBounds, togglePlay, useStory } from '../store'
import { KeyframeTray } from './KeyframeTray'
import { PanelTitle } from './PanelTitle'
import { useDrawReady } from './useDrawReady'
import { useEditorKeys } from './useEditorKeys'
import { useMusicPreview } from './useMusicPreview'

interface Drag {
  slideId: string
  id: string
  /** Pointer position where the drag started, in canvas px. */
  from: { x: number; y: number }
  /** The element's anchor as drawn when the drag started (fractions of the safe area). */
  start: { x: number; y: number }
}

/** The middle column: the canvas preview, with the player pinned to the bottom. */
export function Preview() {
  const { project, selected, selectedElement, t, seek, playing, setPlaying } = useStory()
  const { width, height } = SIZES[project.size]
  const total = storyDuration(project)
  // Plain numbers, so effects don't restart when the spans array is rebuilt each render.
  const { start: slideStart, last: slideLast } = slideBounds({ project, selected })
  // The player covers only the selected slide.
  const shown = Math.min(Math.max(t, slideStart), slideLast)

  const images = useAssets((s) => s.images)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  /** Draggable elements in the frame on screen, in drawing order. */
  const hitsRef = useRef<Hit[]>([])
  const dragRef = useRef<Drag | null>(null)
  /** The slide shown at the playhead. */
  const spanAtT = locate(project, t)?.span
  // Positions are stored as fractions of the safe area.
  const area = { width, height, safe: safeArea(project.size) }
  const areaW = safeWidth(area)
  const areaH = safeHeight(area)
  const [loopSlide, setLoopSlide] = useState(false)
  const fontsReady = useDrawReady(project.slides)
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
  }, [playing, loopSlide, slideStart, slideLast, seek, setPlaying])

  useEditorKeys()

  // The card's keyframe times, for the scrubber to snap to, worked out only when the card changes.
  const slide = project.slides[selected]
  const snapTimes = useMemo(() => keyframeTimes(slide?.elements ?? []).map((k) => slideStart + k), [slide, slideStart])
  const scrubberRef = useRef<HTMLDivElement>(null)
  /** Whether the scrubber is being moved by keys, which step past keyframes rather than snap to them. */
  const byKeys = useRef(false)

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    // Paused right at a slide's start (as after selecting it), show that slide's own
    // first frame rather than the previous slide it is about to transition from.
    const atStart = !playing && locate(project, t)?.local === 0
    if (!ctx || !fontsReady) return
    const hits: Hit[] = []
    renderFrame(ctx, project, t, { images, isolated: atStart, hits })
    hitsRef.current = hits
    // The selected element's box, on the preview only.
    const box = hits.find((h) => h.id === selectedElement)
    if (box) {
      ctx.save()
      ctx.strokeStyle = '#4dabf7'
      ctx.lineWidth = 6
      ctx.setLineDash([16, 10])
      ctx.strokeRect(box.x, box.y, box.w, box.h)
      ctx.restore()
    }
  }, [project, t, width, height, fontsReady, images, playing, selectedElement])

  /** The pointer's position in canvas px. */
  const canvasPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * width) / r.width, y: ((e.clientY - r.top) * height) / r.height }
  }

  /** The topmost element under the pointer. */
  const hitAt = (p: { x: number; y: number }) =>
    [...hitsRef.current].reverse().find((h) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h)

  const startDrag = (e: PointerEvent<HTMLCanvasElement>) => {
    const from = canvasPoint(e)
    const hit = hitAt(from)
    if (!hit || !spanAtT) return
    setPlaying(false)
    e.currentTarget.setPointerCapture(e.pointerId)
    const slideId = project.slides[spanAtT.index].id
    useStory.getState().selectElement(hit.id)
    // Start from where the element is drawn, so a drag never starts with a dead zone after it hit its limit.
    dragRef.current = { slideId, id: hit.id, from, start: hit.anchor }
  }

  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = canvasPoint(e)
    const d = dragRef.current
    e.currentTarget.style.cursor = d ? 'grabbing' : hitAt(p) ? 'grab' : ''
    if (!d) return
    const position = { x: d.start.x + (p.x - d.from.x) / areaW, y: d.start.y + (p.y - d.from.y) / areaH }
    useStory.getState().updateElement(d.slideId, d.id, position)
  }

  const endDrag = () => {
    dragRef.current = null
  }

  return (
    <Card component="section" withBorder radius="md" className="panel card-preview" aria-labelledby="card-preview-heading">
      <PanelTitle id="card-preview-heading">Preview</PanelTitle>
      <div className="preview-pin">
        <Center className="stage-box">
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
        <Divider />
        {/* Laid out on the keyframe tray's columns, so the scrubber spans the same time axis as its tracks. */}
        <div className="player-box">
          <div className="player">
            <Group gap="xs" wrap="nowrap" className="player-buttons">
              <Button variant="default" onClick={togglePlay}>
                {playing ? 'Pause' : 'Play'}
              </Button>
              <Button variant="default" onClick={() => seek(slideStart)}>
                Restart
              </Button>
            </Group>
            <Slider
              ref={scrubberRef}
              onKeyDownCapture={() => (byKeys.current = true)}
              onPointerDownCapture={() => (byKeys.current = false)}
              thumbLabel="Scrub"
              label={null}
              min={slideStart}
              max={slideLast}
              step={0.01}
              value={shown}
              onChange={(value) => {
                // Scrubbing pauses, so the music restarts in sync on the next Play.
                setPlaying(false)
                const secondsPerPx = (slideLast - slideStart) / (scrubberRef.current?.clientWidth || 1)
                seek(byKeys.current ? value : snap(value, snapTimes, SNAP_PX * secondsPerPx))
              }}
              className="player-scrubber"
            />
            <Text ta="center" className="player-time" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {(shown - slideStart).toFixed(1)} / {(slideLast - slideStart).toFixed(1)} s
            </Text>
            <Checkbox className="player-loop" label={`Loop card ${selected + 1}`} checked={loopSlide} onChange={(e) => setLoopSlide(e.currentTarget.checked)} />
          </div>
        </div>
      </div>
      <KeyframeTray />
    </Card>
  )
}
