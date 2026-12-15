import { Button, Card, Center, Checkbox, Divider, Group, ScrollArea, Slider, Stack, Text } from '@mantine/core'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SIZES } from '../model/schema'
import { renderFrame } from '../render/renderFrame'
import { locate, slideSpans, storyDuration } from '../render/timeline'
import { useAssets } from '../assets/assets'
import { useStory } from '../store'
import { getTheme } from '../themes'
import { PanelTitle } from './PanelTitle'
import { useMusicPreview } from './useMusicPreview'
import { useThemeFonts } from './useThemeFonts'

/** The middle column: the canvas preview, with the player pinned to the bottom. */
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
  const fontsReady = useThemeFonts(theme)
  // Music plays along with the whole story; looping one slide stays silent.
  useMusicPreview(playing && !loopSlide, project.music, total)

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
    <Card component="section" withBorder radius="md" className="panel card-preview" aria-labelledby="card-preview-heading">
      <ScrollArea className="panel-scroll" offsetScrollbars="present">
        <Stack>
          <PanelTitle id="card-preview-heading">Card Preview</PanelTitle>
          <Center>
            <div className="stage" style={{ aspectRatio: `${width} / ${height}`, '--ratio': width / height } as CSSProperties}>
              <canvas ref={canvasRef} width={width} height={height} />
            </div>
          </Center>
        </Stack>
      </ScrollArea>
      <Divider />
      <Group justify="center" gap="xs">
        <Button variant="default" onClick={togglePlay}>
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button variant="default" onClick={() => seek(loopSlide ? slideStart : 0)}>
          Restart
        </Button>
        <Slider
          thumbLabel="Scrub"
          label={null}
          min={0}
          max={total}
          step={0.01}
          value={t}
          onChange={(value) => {
            // Scrubbing pauses, so the music restarts in sync on the next Play.
            setPlaying(false)
            seek(value)
          }}
          style={{ flex: '1 1 160px' }}
        />
        <Text miw={90} ta="center" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {t.toFixed(1)} / {total.toFixed(1)} s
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
