import { z } from 'zod'
import { FONT_IDS } from './fonts'

export const SIZES = {
  '9:16': { width: 1080, height: 1920, label: 'Stories and Reels' },
  '4:5': { width: 1080, height: 1350, label: 'Feed portrait' },
  '1:1': { width: 1080, height: 1080, label: 'Feed square' },
} as const

export type SizeId = keyof typeof SIZES

/**
 * A line or paragraph of text on a card. Its position is where its anchor sits,
 * as fractions of the safe area (0 = left or top edge, 1 = right or bottom edge),
 * so it carries over to the other sizes. The anchor is the middle of the text
 * block vertically, and its left edge, centre or right edge by `align`.
 */
export const TextElement = z.object({
  id: z.string(),
  type: z.literal('text'),
  text: z.string(),
  x: z.number(),
  y: z.number(),
  /** Font size in px, at the 1080 px canvas width. */
  size: z.number().min(8).max(600),
  font: z.enum(FONT_IDS),
  bold: z.boolean(),
  /** Any CSS colour. */
  color: z.string().min(1),
  align: z.enum(['left', 'center', 'right']),
  /** Lines wrap at this fraction of the safe area's width. */
  width: z.number().min(0.1).max(1),
  /** Seconds into the card when the text enters. */
  start: z.number().min(0),
})
export type TextElement = z.infer<typeof TextElement>

// Image and Icon join this union.
export const Element = z.discriminatedUnion('type', [TextElement])
export type Element = z.infer<typeof Element>

export const SLIDE_MIN_SECONDS = 1
export const SLIDE_MAX_SECONDS = 15

export const MAX_BACKGROUND_COLORS = 4

/** A card's background: a linear gradient (one colour = solid) that slowly turns and breathes. */
export const Background = z.object({
  colors: z.array(z.string().min(1)).min(1).max(MAX_BACKGROUND_COLORS),
  /** Degrees; 180 runs from the top to the bottom. */
  angle: z.number(),
})
export type Background = z.infer<typeof Background>

/** A card of the story: its background, and its elements drawn in list order (the last is on top). */
export const Slide = z.object({
  id: z.string(),
  /** Seconds. */
  duration: z.number().min(SLIDE_MIN_SECONDS).max(SLIDE_MAX_SECONDS),
  background: Background,
  elements: z.array(Element),
})
export type Slide = z.infer<typeof Slide>

/** Background music for MP4 exports. The audio itself is an asset. */
export const Music = z.object({
  assetId: z.string(),
  /** File name, shown in the editor. */
  name: z.string(),
  /** Seconds into the track where the story starts. */
  offset: z.number().min(0),
  /** 0 to 1. */
  volume: z.number().min(0).max(1),
})
export type Music = z.infer<typeof Music>

/** Bump when the shape changes, and add a step to model/migrations.ts. */
export const SCHEMA_VERSION = 4

export const Project = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  size: z.enum(['9:16', '4:5', '1:1']),
  slides: z.array(Slide).min(1),
  music: Music.nullable(),
})
export type Project = z.infer<typeof Project>
