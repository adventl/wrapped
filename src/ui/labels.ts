import type { Element, KeyframeSetting } from '../model/schema'

/** A short name for an element in the element list and the keyframe tray. */
export function elementName(el: Element): string {
  if (el.type === 'text') return el.text.trim() || 'Empty text'
  if (el.type === 'icon') return el.icon || 'Icon'
  if (el.type === 'chart') return el.style === 'progress' ? `Progress ${el.points[0].value}%` : el.style === 'bar' ? 'Bar chart' : 'Line chart'
  if (el.layout === 'single') return el.assetIds.length ? 'Image' : 'Image (none chosen)'
  const name = { grid: 'Photo grid', carousel: 'Carousel', slide: 'Slide' }[el.layout]
  return `${name} (${el.assetIds.length} photos)`
}

/** Names of the settings that can be keyframed. */
export const SETTING_LABELS: Record<KeyframeSetting, string> = { position: 'Position', size: 'Size', rotation: 'Rotation', opacity: 'Opacity' }
