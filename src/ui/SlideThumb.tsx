import { useEffect, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useAssets } from '../assets/assets'
import { FPS } from '../export/clip'
import { SIZES } from '../model/schema'
import { renderFrame } from '../render/renderFrame'
import { slideSpans } from '../render/timeline'
import { useStory } from '../store'
import { getTheme } from '../themes'
import { useThemeFonts } from './useThemeFonts'

/** Thumbnail width in canvas pixels; about twice its on-screen width, for sharp high-DPI screens. */
const THUMB_WIDTH = 200

// renderFrame draws at the project's full size, so frames are drawn here first and then scaled down.
let fullSize: HTMLCanvasElement | null = null

/** The slide's last frame (as the slide PNG export shows it), drawn small. */
export function SlideThumb({ index }: { index: number }) {
  // Only what this thumbnail's pixels depend on, so editing one slide doesn't redraw every thumbnail.
  // The intro shifts the slide's position, which varies its background.
  const { slide, themeId, size, intro } = useStory(
    useShallow((s) => ({
      slide: s.project.slides[index],
      themeId: s.project.themeId,
      size: s.project.size,
      intro: s.project.intro.enabled,
    })),
  )
  const images = useAssets((s) => s.images)
  const theme = getTheme(themeId)
  const fontsReady = useThemeFonts(theme)
  const { width, height } = SIZES[size]
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const { project } = useStory.getState()
    const span = slideSpans(project)[index]
    const thumb = canvasRef.current?.getContext('2d')
    if (!span || !thumb || !fontsReady) return
    fullSize ??= document.createElement('canvas')
    if (fullSize.width !== width || fullSize.height !== height) {
      fullSize.width = width
      fullSize.height = height
    }
    renderFrame(fullSize.getContext('2d')!, project, theme, span.end - 1 / FPS, { isolated: true, images })
    thumb.drawImage(fullSize, 0, 0, thumb.canvas.width, thumb.canvas.height)
  }, [slide, intro, theme, index, width, height, images, fontsReady])

  return (
    <canvas
      ref={canvasRef}
      className="thumb-canvas"
      width={THUMB_WIDTH}
      height={Math.round((THUMB_WIDTH * height) / width)}
      aria-hidden="true"
    />
  )
}
