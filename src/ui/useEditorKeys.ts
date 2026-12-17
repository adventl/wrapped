import { useEffect } from 'react'
import { FPS } from '../export/clip'
import { safeArea, safeHeight, safeWidth } from '../render/context'
import { animatedElement, changeKeyframesAt, deleteKeyframesAt, KEYFRAME_EPSILON, keyframeTimes } from '../render/keyframes'
import { SIZES } from '../model/schema'
import { slideBounds, slideTime, togglePlay, useStory } from '../store'

/** Whether keys typed here are the field's own, so shortcuts leave them alone. */
function ownsKeys(el: EventTarget | null): boolean {
  return el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.getAttribute('role') === 'slider')
}

/**
 * The editor's keyboard shortcuts, except in text fields and sliders:
 * Space plays or pauses; Delete deletes the selected keyframe, else the selected element;
 * arrows move the selected keyframe a frame, else nudge the selected element a px (Shift: 10);
 * , and . jump to the previous and next keyframe; Home and End to the card's start and end;
 * Esc clears the keyframe selection, then the element selection.
 */
export function useEditorKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || ownsKeys(e.target)) return
      const s = useStory.getState()
      const slide = s.project.slides[s.selected]
      if (!slide) return
      const { start, last } = slideBounds(s)
      const element = slide.elements.find((el) => el.id === s.selectedElement)
      const key = element && s.selectedKeyframe?.elementId === element.id ? s.selectedKeyframe : null
      const step = e.shiftKey ? 10 : 1
      const seek = (t: number) => {
        s.setPlaying(false)
        s.seek(t)
      }

      switch (e.key) {
        case ' ':
          togglePlay()
          break
        case 'Delete':
        case 'Backspace':
          if (key) {
            s.updateElement(slide.id, key.elementId, { keyframes: deleteKeyframesAt(element!, key.t, key.setting) })
            s.selectKeyframe(null)
          } else if (element) {
            s.deleteElement(slide.id, element.id)
          } else return
          break
        case 'ArrowLeft':
        case 'ArrowRight':
        case 'ArrowUp':
        case 'ArrowDown': {
          const sign = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1
          const across = e.key === 'ArrowLeft' || e.key === 'ArrowRight'
          if (key) {
            if (!across) return
            const to = Math.min(Math.max(key.t + (sign * step) / FPS, 0), slide.duration)
            s.updateElement(slide.id, key.elementId, { keyframes: changeKeyframesAt(element!, key.t, { t: to }, key.setting) })
            s.selectKeyframe({ ...key, t: to })
          } else if (element) {
            // Canvas px, as fractions of the safe area, from where the element is at the playhead.
            const area = { ...SIZES[s.project.size], safe: safeArea(s.project.size) }
            const now = animatedElement(element, slideTime(s, slide.id))
            const patch = across ? { x: now.x + (sign * step) / safeWidth(area) } : { y: now.y + (sign * step) / safeHeight(area) }
            s.updateElement(slide.id, element.id, patch)
          } else return
          break
        }
        case ',':
        case '.': {
          const now = slideTime(s, slide.id)
          const times = keyframeTimes(element ? [element] : slide.elements)
          const to = e.key === ',' ? times.filter((k) => k < now - KEYFRAME_EPSILON).at(-1) : times.find((k) => k > now + KEYFRAME_EPSILON)
          if (to === undefined) return
          seek(start + to)
          break
        }
        case 'Home':
          seek(start)
          break
        case 'End':
          seek(last)
          break
        case 'Escape':
          if (s.selectedKeyframe) s.selectKeyframe(null)
          else if (s.selectedElement) s.selectElement(null)
          else return
          break
        default:
          return
      }
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
