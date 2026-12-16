import { ActionIcon, Menu, ScrollArea, Text, UnstyledButton } from '@mantine/core'
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react'
import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { EASES, KEYFRAME_SETTINGS, type Ease, type Element, type KeyframeSetting } from '../model/schema'
import { changeKeyframe, deleteKeyframe } from '../render/keyframes'
import { slideTime, useStory } from '../store'
import { elementName, SETTING_LABELS } from './labels'

const EASE_LABELS: Record<Ease, string> = { linear: 'Linear', in: 'Ease in', out: 'Ease out', inOut: 'Ease in-out' }

/** Shortest time an element is on the card, in seconds. */
const MIN_ON = 0.1

const round = (t: number) => Math.round(t * 100) / 100
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/**
 * Pointer handlers for dragging along a track. `press` runs when the pointer goes
 * down and returns what to do as it moves, given the seconds moved.
 */
function useSecondsDrag(duration: number, press: () => (dt: number) => void) {
  const drag = useRef<{ x: number; secondsPerPx: number; moved: boolean; move: (dt: number) => void } | null>(null)
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      const track = e.currentTarget.closest('.tray-track')!.getBoundingClientRect()
      drag.current = { x: e.clientX, secondsPerPx: duration / track.width, moved: false, move: press() }
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current
      if (!d) return
      const dx = e.clientX - d.x
      // A few px of jitter still counts as a click.
      if (Math.abs(dx) > 3) d.moved = true
      if (d.moved) d.move(dx * d.secondsPerPx)
    },
    onPointerUp: () => {
      drag.current = null
    },
    onPointerCancel: () => {
      drag.current = null
    },
  }
}

interface RowProps {
  label: ReactNode
  /** The playhead as a fraction of the card. */
  playhead: number
  children?: ReactNode
}

/** A label, then a track across the card's duration with the playhead on it. */
function Row({ label, playhead, children }: RowProps) {
  return (
    <div className="tray-row">
      <div className="tray-label">{label}</div>
      <div className="tray-track">
        {children}
        <div className="tray-playhead" style={{ left: `${playhead * 100}%` }} />
      </div>
    </div>
  )
}

interface ElementProps {
  element: Element
  duration: number
  onChange: (patch: Partial<Element>) => void
}

/** When the element is on the card: drag the bar to move it (and its keyframes), or an end to change it. */
function TimeBar({ element, duration, onChange }: ElementProps) {
  const end = Math.min(element.end, duration)
  const move = useSecondsDrag(duration, () => {
    const { start, end, keyframes } = element
    return (dt) => {
      const d = round(clamp(dt, -start, duration - MIN_ON - start))
      const shifted = Object.fromEntries(Object.entries(keyframes).map(([s, keys]) => [s, keys.map((k) => ({ ...k, t: Math.max(0, round(k.t + d)) }))]))
      onChange({ start: start + d, end: end + d, keyframes: shifted })
    }
  })
  const moveStart = useSecondsDrag(duration, () => {
    const { start } = element
    return (dt) => onChange({ start: round(clamp(start + dt, 0, end - MIN_ON)) })
  })
  const moveEnd = useSecondsDrag(duration, () => (dt) => onChange({ end: round(clamp(end + dt, element.start + MIN_ON, duration)) }))

  return (
    <div className="tray-bar" style={{ left: `${(element.start / duration) * 100}%`, right: `${(1 - end / duration) * 100}%` }} {...move}>
      <div className="tray-bar-end" style={{ left: 0 }} {...moveStart} />
      <div className="tray-bar-end" style={{ right: 0 }} {...moveEnd} />
    </div>
  )
}

interface DiamondProps extends ElementProps {
  setting: KeyframeSetting
  index: number
}

/** A keyframe: drag it to retime it, click it for its ease, or to delete it. */
function Diamond({ element, setting, index, duration, onChange }: DiamondProps) {
  const [menu, setMenu] = useState(false)
  /** Whether the last press moved the keyframe, so its click doesn't open the menu. */
  const dragged = useRef(false)
  const key = element.keyframes[setting]![index]
  const drag = useSecondsDrag(duration, () => {
    const from = key.t
    dragged.current = false
    return (dt) => {
      dragged.current = true
      onChange({ keyframes: changeKeyframe(element, setting, index, { t: round(clamp(from + dt, 0, duration)) }) })
    }
  })

  return (
    <Menu opened={menu} onChange={(opened) => setMenu(opened && !dragged.current)} position="top">
      <Menu.Target>
        <button
          type="button"
          className="tray-diamond"
          style={{ left: `${(key.t / duration) * 100}%` }}
          aria-label={`${SETTING_LABELS[setting]} keyframe at ${key.t.toFixed(2)} s, ${EASE_LABELS[key.ease]}`}
          {...drag}
        />
      </Menu.Target>
      <Menu.Dropdown>
        {EASES.map((ease) => (
          <Menu.Item key={ease} fw={ease === key.ease ? 700 : undefined} onClick={() => onChange({ keyframes: changeKeyframe(element, setting, index, { ease }) })}>
            {EASE_LABELS[ease]}
          </Menu.Item>
        ))}
        <Menu.Divider />
        <Menu.Item color="red" onClick={() => onChange({ keyframes: deleteKeyframe(element, setting, index) })}>
          Delete
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}

/**
 * The keyframe tray, under the preview: a row per element of the selected card with
 * when it's on, which opens into a lane of keyframes per setting.
 */
export function KeyframeTray() {
  const s = useStory(
    useShallow((s) => {
      const slide = s.project.slides[s.selected]
      return {
        slide,
        t: slide ? slideTime(s, slide.id) : 0,
        selectedElement: s.selectedElement,
        selectElement: s.selectElement,
        updateElement: s.updateElement,
      }
    }),
  )
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  if (!s.slide?.elements.length) return null
  const { slide } = s
  const duration = slide.duration
  const playhead = s.t / duration

  return (
    <ScrollArea.Autosize mah={180} offsetScrollbars="present" aria-label="Keyframes">
      {slide.elements.map((el) => {
        const onChange = (patch: Partial<Element>) => s.updateElement(slide.id, el.id, patch)
        const open = expanded[el.id]
        const allTimes = [...new Set(KEYFRAME_SETTINGS.flatMap((setting) => (el.keyframes[setting] ?? []).map((k) => k.t)))]
        return (
          <div key={el.id}>
            <Row
              playhead={playhead}
              label={
                <>
                  <ActionIcon variant="subtle" size="sm" onClick={() => setExpanded({ ...expanded, [el.id]: !open })} aria-label={open ? 'Hide keyframes' : 'Show keyframes'} aria-expanded={!!open}>
                    {open ? <IconChevronDown size={14} /> : <IconChevronRight size={14} />}
                  </ActionIcon>
                  <UnstyledButton onClick={() => s.selectElement(el.id)} style={{ minWidth: 0 }}>
                    <Text size="xs" truncate fw={el.id === s.selectedElement ? 700 : undefined}>
                      {elementName(el)}
                    </Text>
                  </UnstyledButton>
                </>
              }
            >
              <TimeBar element={el} duration={duration} onChange={onChange} />
              {!open && allTimes.map((t) => <div key={t} className="tray-diamond tray-diamond-summary" style={{ left: `${(t / duration) * 100}%` }} />)}
            </Row>
            {open &&
              KEYFRAME_SETTINGS.map((setting) => (
                <Row key={setting} playhead={playhead} label={<Text size="xs" c="dimmed" pl={28}>{SETTING_LABELS[setting]}</Text>}>
                  {(el.keyframes[setting] ?? []).map((_, i) => (
                    <Diamond key={i} element={el} setting={setting} index={i} duration={duration} onChange={onChange} />
                  ))}
                </Row>
              ))}
          </div>
        )
      })}
    </ScrollArea.Autosize>
  )
}
