import { ActionIcon, Group } from '@mantine/core'
import { IconChevronLeft, IconChevronRight, IconDiamond, IconDiamondFilled } from '@tabler/icons-react'
import type { Element, KeyframeSetting } from '../model/schema'
import { deleteKeyframe, KEYFRAME_EPSILON, setKeyframe } from '../render/keyframes'
import { SETTING_LABELS } from './labels'

interface Props {
  element: Element
  setting: KeyframeSetting
  /** The playhead, in seconds into the card. */
  t: number
  onChange: (patch: Partial<Element>) => void
  /** Moves the playhead to a time in the card. */
  onSeek: (t: number) => void
}

/**
 * A setting's keyframe controls: the diamond adds a keyframe at the playhead, or
 * deletes the one there (then it's filled); the arrows go to the previous and next one.
 */
export function KeyframeButtons({ element, setting, t, onChange, onSeek }: Props) {
  const keys = element.keyframes[setting] ?? []
  const at = keys.findIndex((k) => Math.abs(k.t - t) < KEYFRAME_EPSILON)
  const times = keys.map((k) => k.t).sort((a, b) => a - b)
  const prev = times.filter((k) => k < t - KEYFRAME_EPSILON).at(-1)
  const next = times.find((k) => k > t + KEYFRAME_EPSILON)
  const label = SETTING_LABELS[setting]

  return (
    <Group gap={0} wrap="nowrap">
      <ActionIcon variant="subtle" size="sm" disabled={prev === undefined} onClick={() => prev !== undefined && onSeek(prev)} aria-label={`Previous ${label} keyframe`}>
        <IconChevronLeft size={14} />
      </ActionIcon>
      <ActionIcon
        variant="subtle"
        size="sm"
        aria-pressed={at >= 0}
        onClick={() => onChange({ keyframes: at >= 0 ? deleteKeyframe(element, setting, at) : setKeyframe(element, setting, t) })}
        aria-label={at >= 0 ? `Delete ${label} keyframe` : `Add ${label} keyframe`}
      >
        {at >= 0 ? <IconDiamondFilled size={14} /> : <IconDiamond size={14} />}
      </ActionIcon>
      <ActionIcon variant="subtle" size="sm" disabled={next === undefined} onClick={() => next !== undefined && onSeek(next)} aria-label={`Next ${label} keyframe`}>
        <IconChevronRight size={14} />
      </ActionIcon>
    </Group>
  )
}
