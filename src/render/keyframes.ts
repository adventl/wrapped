import { KEYFRAME_SETTINGS, type Ease, type Element, type Keyframe, type KeyframeSetting } from '../model/schema'
import { pausedTimeline } from './anim'

/** Keyframes closer than this to a time (seconds) are at that time. */
export const KEYFRAME_EPSILON = 0.005

const ANIME_EASES: Record<Ease, string> = { linear: 'linear', in: 'inCubic', out: 'outCubic', inOut: 'inOutCubic' }

/** The element fields a setting keyframes. */
export function settingFields(el: Element, setting: KeyframeSetting): string[] {
  if (setting === 'position') return ['x', 'y']
  if (setting === 'size') return [el.type === 'text' || el.type === 'icon' ? 'size' : 'width']
  return [setting]
}

export function hasKeyframes(el: Element): boolean {
  return KEYFRAME_SETTINGS.some((s) => el.keyframes[s]?.length)
}

/** A setting's keyframes, earliest first. */
export function sortedKeyframes(el: Element, setting: KeyframeSetting): Keyframe[] {
  return [...(el.keyframes[setting] ?? [])].sort((a, b) => a.t - b.t)
}

/**
 * The element as it is `t` seconds into its card: each keyframed setting holds its
 * first keyframe's values before it, its last one's after it, and anime.js
 * interpolates in between, seeked to t, so preview and export get the same values.
 */
export function animatedElement<E extends Element>(el: E, t: number): E {
  if (!hasKeyframes(el)) return el
  const values: Record<string, number> = {}
  const tl = pausedTimeline((x) => x)
  for (const setting of KEYFRAME_SETTINGS) {
    const keys = sortedKeyframes(el, setting)
    if (!keys.length) continue
    for (const field of settingFields(el, setting)) {
      values[field] = keys[0].value[field]
      if (keys.length < 2) continue
      // One anime.js keyframe per segment: from each keyframe to the next, with the first one's ease.
      const segments = keys.slice(1).map((k, i) => ({ to: k.value[field], duration: Math.max(k.t - keys[i].t, 1e-6), ease: ANIME_EASES[keys[i].ease] }))
      tl.add(values, { [field]: segments }, keys[0].t)
    }
  }
  tl.seek(t)
  return { ...el, ...values }
}

/**
 * The element's keyframes with one added at t, with the setting's values from `from`
 * (by default its values at t), or with that one updated if there is one already.
 */
export function setKeyframe(el: Element, setting: KeyframeSetting, t: number, from: Element = animatedElement(el, t)): Element['keyframes'] {
  const fields = from as unknown as Record<string, number>
  const value = Object.fromEntries(settingFields(el, setting).map((f) => [f, fields[f]]))
  const keys = el.keyframes[setting] ?? []
  const at = keys.findIndex((k) => Math.abs(k.t - t) < KEYFRAME_EPSILON)
  const next = at >= 0 ? keys.map((k, i) => (i === at ? { ...k, value } : k)) : [...keys, { t, value, ease: 'linear' as const }]
  return { ...el.keyframes, [setting]: next }
}

/** The element's keyframes without keyframe `index` of a setting. */
export function deleteKeyframe(el: Element, setting: KeyframeSetting, index: number): Element['keyframes'] {
  return { ...el.keyframes, [setting]: (el.keyframes[setting] ?? []).filter((_, i) => i !== index) }
}

/**
 * Auto-keyframing: after a change to an element at `t` seconds into its card,
 * each changed setting that has keyframes gets one at t with the new values.
 */
export function autoKeyframe(el: Element, patch: Partial<Element>, t: number): Element {
  // A setting's fields that the patch leaves out keep their values at t.
  const now = { ...animatedElement(el, t), ...patch } as Element
  let keyframes = patch.keyframes ?? el.keyframes
  for (const setting of KEYFRAME_SETTINGS) {
    if (keyframes[setting]?.length && settingFields(el, setting).some((f) => f in patch)) {
      keyframes = setKeyframe({ ...el, keyframes }, setting, t, now)
    }
  }
  return { ...el, ...patch, keyframes } as Element
}

/** Whether a keyframe is at time t (and of `setting`, if given; else of any setting). */
const isAt = (key: Keyframe, keySetting: KeyframeSetting, t: number, setting?: KeyframeSetting) =>
  (!setting || keySetting === setting) && Math.abs(key.t - t) < KEYFRAME_EPSILON

/** The element's keyframes with those at t (of `setting`, or of all settings) changed, for example moved to another time. */
export function changeKeyframesAt(el: Element, t: number, patch: Partial<Keyframe>, setting?: KeyframeSetting): Element['keyframes'] {
  return Object.fromEntries(Object.entries(el.keyframes).map(([s, keys]) => [s, keys.map((k) => (isAt(k, s as KeyframeSetting, t, setting) ? { ...k, ...patch } : k))]))
}

/** The element's keyframes without those at t (of `setting`, or of all settings). */
export function deleteKeyframesAt(el: Element, t: number, setting?: KeyframeSetting): Element['keyframes'] {
  return Object.fromEntries(Object.entries(el.keyframes).map(([s, keys]) => [s, keys.filter((k) => !isAt(k, s as KeyframeSetting, t, setting))]))
}

/** Every time the elements have a keyframe at, earliest first, without repeats. */
export function keyframeTimes(elements: Element[]): number[] {
  const times = elements.flatMap((el) => KEYFRAME_SETTINGS.flatMap((s) => (el.keyframes[s] ?? []).map((k) => k.t)))
  return [...new Set(times)].sort((a, b) => a - b)
}

/** t, or the nearest of the sorted `times` if one is within `within` of it. A binary search, so it's cheap on every pointer move. */
export function snap(t: number, times: number[], within: number): number {
  let lo = 0
  let hi = times.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (times[mid] < t) lo = mid + 1
    else hi = mid
  }
  // times[lo] is the first at or after t; times[lo - 1] the last before it.
  const near = [times[lo - 1], times[lo]].filter((x) => x !== undefined && Math.abs(x - t) <= within)
  return near.length ? near.reduce((a, b) => (Math.abs(a - t) <= Math.abs(b - t) ? a : b)) : t
}

/** How close, in screen px, a time has to be to a keyframe to snap to it. */
export const SNAP_PX = 6
