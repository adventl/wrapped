import { ActionIcon, Menu, ScrollArea, Text, UnstyledButton } from '@mantine/core'
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react'
import { useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { EASES, ELEMENT_MIN_SECONDS, KEYFRAME_SETTINGS, type Ease, type Element, type KeyframeSetting } from '../model/schema'
import { changeKeyframesAt, deleteKeyframesAt, KEYFRAME_EPSILON, keyframeTimes, snap, SNAP_PX } from '../render/keyframes'
import { slideBounds, slideTime, useStory } from '../store'
import { elementName, SETTING_LABELS } from './labels'

const EASE_LABELS: Record<Ease, string> = { linear: 'Linear', in: 'Ease in', out: 'Ease out', inOut: 'Ease in-out' }

const round = (t: number) => Math.round(t * 100) / 100
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/** How long a press is held, in ms, to open a keyframe's menu on a touch screen. */
const HOLD_MS = 500

interface DragOptions {
  /** Runs when the pointer goes down, with the track's seconds per px; returns what to do as it moves, given the seconds moved. */
  press: (secondsPerPx: number) => (dt: number) => void
  /** Runs when the pointer comes up without having moved. */
  click?: (e: PointerEvent<HTMLElement>) => void
  /** Runs when the pointer is held down without moving. */
  hold?: () => void
}

/** Pointer handlers for dragging along a track. */
function useSecondsDrag(duration: number, { press, click, hold }: DragOptions) {
  const drag = useRef<{ x: number; secondsPerPx: number; moved: boolean; timer?: number; move: (dt: number) => void } | null>(null)
  const end = () => {
    clearTimeout(drag.current?.timer)
    drag.current = null
  }
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      const track = e.currentTarget.closest('.tray-track')!.getBoundingClientRect()
      const secondsPerPx = duration / track.width
      const d: NonNullable<typeof drag.current> = { x: e.clientX, secondsPerPx, moved: false, move: press(secondsPerPx) }
      // Once held, it's not a click or a drag.
      if (hold && e.pointerType === 'touch') d.timer = window.setTimeout(() => ((d.moved = true), hold(), (drag.current = null)), HOLD_MS)
      drag.current = d
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current
      if (!d) return
      const dx = e.clientX - d.x
      // A few px of jitter still counts as a click.
      if (Math.abs(dx) > 3) {
        d.moved = true
        clearTimeout(d.timer)
      }
      if (d.moved) d.move(dx * d.secondsPerPx)
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      if (drag.current && !drag.current.moved) click?.(e)
      end()
    },
    onPointerCancel: end,
  }
}

interface RowProps {
  label: ReactNode
  /** The playhead as a fraction of the card. */
  playhead: number
  /** Moves the playhead to the pointer. */
  seekAt: (e: PointerEvent<HTMLElement>) => void
  children?: ReactNode
}

/** A label, then a track across the card's duration with the playhead on it: press or drag on it to move the playhead. */
function Row({ label, playhead, seekAt, children }: RowProps) {
  const scrub = (e: PointerEvent<HTMLDivElement>) => e.currentTarget.hasPointerCapture(e.pointerId) && seekAt(e)
  return (
    <div className="tray-row">
      <div className="tray-label">{label}</div>
      <div
        className="tray-track"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          seekAt(e)
        }}
        onPointerMove={scrub}
      >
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

/** When the element is on the card: drag the bar to move it (and its keyframes), or an end to change it; click it to move the playhead. */
function TimeBar({ element, duration, onChange, seekAt }: ElementProps & Pick<RowProps, 'seekAt'>) {
  const end = Math.min(element.end, duration)
  const move = useSecondsDrag(duration, {
    click: seekAt,
    press: () => {
    const { start, end, keyframes } = element
    return (dt) => {
      const d = round(clamp(dt, -start, duration - ELEMENT_MIN_SECONDS - start))
      const shifted = Object.fromEntries(Object.entries(keyframes).map(([s, keys]) => [s, keys.map((k) => ({ ...k, t: Math.max(0, round(k.t + d)) }))]))
      onChange({ start: start + d, end: end + d, keyframes: shifted })
    }
  }})
  const moveStart = useSecondsDrag(duration, {
    click: seekAt,
    press: () => {
      const { start } = element
      return (dt) => onChange({ start: round(clamp(start + dt, 0, end - ELEMENT_MIN_SECONDS)) })
    },
  })
  const moveEnd = useSecondsDrag(duration, { click: seekAt, press: () => (dt) => onChange({ end: round(clamp(end + dt, element.start + ELEMENT_MIN_SECONDS, duration)) }) })

  return (
    <div className="tray-bar" style={{ left: `${(element.start / duration) * 100}%`, right: `${(1 - end / duration) * 100}%` }} {...move}>
      <div className="tray-bar-end" style={{ left: 0 }} {...moveStart} />
      <div className="tray-bar-end" style={{ right: 0 }} {...moveEnd} />
    </div>
  )
}

interface DiamondProps extends ElementProps {
  /** The keyframe's time, in seconds into the card. */
  t: number
  /** Its setting; none for a diamond in the element's own row, which stands for its keyframes of every setting at t. */
  setting?: KeyframeSetting
  /** The card's keyframe times, earliest first, to snap to. */
  times: number[]
  /** The playhead, in seconds into the card, to snap to. */
  playhead: number
}

/**
 * A keyframe: click it to select it and move the playhead to it, drag it to retime it,
 * right-click it (or hold it, on a touch screen) for its ease, or to delete it.
 */
function Diamond({ element, t, setting, times, playhead, duration, onChange }: DiamondProps) {
  const [menu, setMenu] = useState(false)
  const { selectKeyframe, selected } = useStory(
    useShallow((s) => {
      const k = s.selectedKeyframe
      return { selectKeyframe: s.selectKeyframe, selected: !!k && k.elementId === element.id && k.setting === setting && Math.abs(k.t - t) < KEYFRAME_EPSILON }
    }),
  )
  const keys = setting ? (element.keyframes[setting] ?? []) : KEYFRAME_SETTINGS.flatMap((s) => element.keyframes[s] ?? [])
  const ease = keys.find((k) => Math.abs(k.t - t) < KEYFRAME_EPSILON)?.ease
  const drag = useSecondsDrag(duration, {
    press: (secondsPerPx) => {
      selectKeyframe({ elementId: element.id, t, setting })
      // Worked out once per drag, so each move is only a binary search.
      const targets = [...times.filter((k) => Math.abs(k - t) >= KEYFRAME_EPSILON), playhead].sort((a, b) => a - b)
      const from = element
      return (dt) => {
        const to = snap(round(clamp(t + dt, 0, duration)), targets, SNAP_PX * secondsPerPx)
        onChange({ keyframes: changeKeyframesAt(from, t, { t: to }, setting) })
        selectKeyframe({ elementId: element.id, t: to, setting })
      }
    },
    click: () => seekTo(t),
    hold: () => setMenu(true),
  })
  const label = setting ? SETTING_LABELS[setting] : 'All'

  return (
    // Only right-click or holding opens the menu, not a click.
    <Menu opened={menu} onChange={(opened) => !opened && setMenu(false)} position="top">
      <Menu.Target>
        <button
          type="button"
          className="tray-diamond"
          data-selected={selected || undefined}
          style={{ left: `${(t / duration) * 100}%` }}
          aria-label={`${label} keyframe at ${t.toFixed(2)} s${ease ? `, ${EASE_LABELS[ease]}` : ''}`}
          aria-pressed={selected}
          // Pressing it with the keyboard (a click with no pointer) selects it too.
          onClick={(e) => {
            if (e.detail > 0) return
            selectKeyframe({ elementId: element.id, t, setting })
            seekTo(t)
          }}
          onContextMenu={(e) => {
            e.preventDefault()
            setMenu(true)
          }}
          {...drag}
        />
      </Menu.Target>
      <Menu.Dropdown>
        {EASES.map((e) => (
          <Menu.Item key={e} fw={e === ease ? 700 : undefined} onClick={() => onChange({ keyframes: changeKeyframesAt(element, t, { ease: e }, setting) })}>
            {EASE_LABELS[e]}
          </Menu.Item>
        ))}
        <Menu.Divider />
        <Menu.Item
          color="red"
          onClick={() => {
            onChange({ keyframes: deleteKeyframesAt(element, t, setting) })
            if (selected) selectKeyframe(null)
          }}
        >
          Delete
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}

/** Pauses and moves the playhead to `local` seconds into the selected card. */
function seekTo(local: number) {
  const s = useStory.getState()
  s.setPlaying(false)
  s.seek(slideBounds(s).start + local)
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
  // Worked out only when the card changes, not on every playback tick.
  const times = useMemo(() => keyframeTimes(s.slide?.elements ?? []), [s.slide])
  if (!s.slide?.elements.length) return null
  const { slide } = s
  const duration = slide.duration
  const playhead = s.t / duration

  /** Moves the playhead to the pointer on a track, snapping to a keyframe near it. */
  const seekAt = (e: PointerEvent<HTMLElement>) => {
    const track = e.currentTarget.closest('.tray-track')!.getBoundingClientRect()
    const secondsPerPx = duration / track.width
    seekTo(snap(clamp((e.clientX - track.left) * secondsPerPx, 0, duration), times, SNAP_PX * secondsPerPx))
  }

  return (
    <ScrollArea.Autosize mah={180} className="tray" aria-label="Keyframes">
      {slide.elements.map((el) => {
        const onChange = (patch: Partial<Element>) => s.updateElement(slide.id, el.id, patch)
        const open = expanded[el.id]
        // In the order they're stored, not by time, so a dragged diamond keeps its place (and its pointer).
        const allTimes = [...new Set(KEYFRAME_SETTINGS.flatMap((setting) => (el.keyframes[setting] ?? []).map((k) => k.t)))]
        const diamond = { element: el, duration, onChange, times, playhead: s.t }
        return (
          <div key={el.id}>
            <Row
              playhead={playhead}
              seekAt={seekAt}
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
              <TimeBar element={el} duration={duration} onChange={onChange} seekAt={seekAt} />
              {allTimes.map((t, i) => <Diamond key={i} t={t} {...diamond} />)}
            </Row>
            {open &&
              KEYFRAME_SETTINGS.map((setting) => (
                <Row key={setting} playhead={playhead} seekAt={seekAt} label={<Text size="xs" c="dimmed" pl={28}>{SETTING_LABELS[setting]}</Text>}>
                  {(el.keyframes[setting] ?? []).map((k, i) => (
                    <Diamond key={i} t={k.t} setting={setting} {...diamond} />
                  ))}
                </Row>
              ))}
          </div>
        )
      })}
    </ScrollArea.Autosize>
  )
}
