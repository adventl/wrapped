import type { Element, KeyframeSetting } from '../model/schema'

/** A short name for an element in the element list and the keyframe tray. */
export function elementName(el: Element): string {
  if (el.type === 'text') return el.text.trim() || 'Empty text'
  if (el.type === 'image') return el.assetId ? 'Image' : 'Image (none chosen)'
  if (el.type === 'icon') return el.icon || 'Icon'
  if (el.type === 'progress') return `Progress ${el.value}%`
  if (el.type === 'chart') return el.style === 'bar' ? 'Bar chart' : 'Line chart'
  return `${el.type === 'carousel' ? 'Carousel' : 'Photo grid'} (${el.assetIds.length} photos)`
}

/** Names of the settings that can be keyframed. */
export const SETTING_LABELS: Record<KeyframeSetting, string> = { position: 'Position', size: 'Size', rotation: 'Rotation', opacity: 'Opacity' }
