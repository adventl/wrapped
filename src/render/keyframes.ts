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

/** The element's keyframes with keyframe `index` of a setting changed. */
export function changeKeyframe(el: Element, setting: KeyframeSetting, index: number, patch: Partial<Keyframe>): Element['keyframes'] {
  return { ...el.keyframes, [setting]: (el.keyframes[setting] ?? []).map((k, i) => (i === index ? { ...k, ...patch } : k)) }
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
