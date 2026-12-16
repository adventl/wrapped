import type { Element, KeyframeSetting } from '../model/schema'

/** A short name for an element in the element list and the keyframe tray. */
export function elementName(el: Element): string {
  if (el.type === 'text') return el.text.trim() || 'Empty text'
  if (el.type === 'image') return el.assetId ? 'Image' : 'Image (none chosen)'
  return el.icon || 'Icon'
}

/** Names of the settings that can be keyframed. */
export const SETTING_LABELS: Record<KeyframeSetting, string> = { position: 'Position', size: 'Size', rotation: 'Rotation', opacity: 'Opacity' }
