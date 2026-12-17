import { z } from 'zod'
import { FONT_IDS } from './fonts'
import { TEXT_ANIMATION_IDS } from './textAnimations'

export const SIZES = {
  '9:16': { width: 1080, height: 1920, label: 'Stories and Reels' },
  '4:5': { width: 1080, height: 1350, label: 'Feed portrait' },
  '1:1': { width: 1080, height: 1080, label: 'Feed square' },
} as const

export type SizeId = keyof typeof SIZES

/** The settings that can be keyframed, each on its own. */
export const KEYFRAME_SETTINGS = ['position', 'size', 'rotation', 'opacity'] as const
export type KeyframeSetting = (typeof KEYFRAME_SETTINGS)[number]

export const EASES = ['linear', 'in', 'out', 'inOut'] as const
export type Ease = (typeof EASES)[number]

/** A saved value of one setting at a moment of the card. */
export const Keyframe = z.object({
  /** Seconds into the card. */
  t: z.number().min(0),
  /** The setting's fields at t, by name: x and y for Position, size or width for Size. */
  value: z.record(z.string(), z.number()),
  /** How the motion from this keyframe to the next one speeds up or slows down. */
  ease: z.enum(EASES),
})
export type Keyframe = z.infer<typeof Keyframe>

/**
 * What every element has. Its position is where its anchor sits, as fractions of
 * the safe area (0 = left or top edge, 1 = right or bottom edge), so it carries
 * over to the other sizes. The anchor is the element's centre. A Text element's
 * box is its wrap width wide, and its lines are aligned inside that box.
 */
const Placed = {
  id: z.string(),
  x: z.number(),
  y: z.number(),
  /** Seconds into the card when the element enters. */
  start: z.number().min(0),
  /** Seconds into the card when it leaves; past the card's end it stays to the end. */
  end: z.number().min(0),
  /** Degrees, clockwise. */
  rotation: z.number(),
  /** 0 to 1. */
  opacity: z.number().min(0).max(1),
  /** Keyframes per setting, in any order. A keyframed setting takes its values from them, not from the fields above. */
  keyframes: z.partialRecord(z.enum(KEYFRAME_SETTINGS), z.array(Keyframe)),
}

/** A line or paragraph of text. */
export const TextElement = z.object({
  ...Placed,
  type: z.literal('text'),
  text: z.string(),
  /** Font size in px, at the 1080 px canvas width. */
  size: z.number().min(8).max(600),
  font: z.enum(FONT_IDS),
  bold: z.boolean(),
  /** Any CSS colour. */
  color: z.string().min(1),
  align: z.enum(['left', 'center', 'right']),
  /** Lines wrap at this fraction of the safe area's width. */
  width: z.number().min(0.1).max(1),
  /** How the text enters (see render/textAnimations.ts). Rise for texts saved before there was a choice. */
  animation: z.enum(TEXT_ANIMATION_IDS).default('rise'),
})
export type TextElement = z.infer<typeof TextElement>

/** A photo from the user's device, at its own aspect ratio. */
export const ImageElement = z.object({
  ...Placed,
  type: z.literal('image'),
  /** Null until the user picks an image: a placeholder box is drawn. */
  assetId: z.string().nullable(),
  /** Fraction of the safe area's width. */
  width: z.number().min(0.05).max(2),
  /** Corner radius in px. */
  radius: z.number().min(0),
})
export type ImageElement = z.infer<typeof ImageElement>

/** A Tabler icon (by name), drawn as lines in one colour, or an emoji. */
export const IconElement = z.object({
  ...Placed,
  type: z.literal('icon'),
  source: z.enum(['tabler', 'emoji']),
  /** The Tabler icon's name, or the emoji itself. */
  icon: z.string(),
  /** Height in px. */
  size: z.number().min(8).max(1200),
  /** Line colour of a Tabler icon; emoji keep their own colours. */
  color: z.string().min(1),
})
export type IconElement = z.infer<typeof IconElement>

/** How fast the background turns or breathes, or a carousel turns. */
export const SPEEDS = ['off', 'slow', 'normal', 'fast'] as const
export type Speed = (typeof SPEEDS)[number]

/** A bar that fills from empty to its value as it enters. */
export const ProgressElement = z.object({
  ...Placed,
  type: z.literal('progress'),
  /** Percent filled, 0 to 100. */
  value: z.number().min(0).max(100),
  /** Fraction of the safe area's width. */
  width: z.number().min(0.05).max(2),
  /** Thickness in px. */
  height: z.number().min(4).max(400),
  color: z.string().min(1),
  /** Colour of the unfilled part. */
  track: z.string().min(1),
})
export type ProgressElement = z.infer<typeof ProgressElement>

export const MAX_CHART_POINTS = 12

/** One bar of a bar chart, or one point of a line chart. */
export const ChartPoint = z.object({ label: z.string(), value: z.number() })
export type ChartPoint = z.infer<typeof ChartPoint>

/** A bar or line chart, with values above and labels below. Bars grow in one by one; a line draws from left to right. */
export const ChartElement = z.object({
  ...Placed,
  type: z.literal('chart'),
  style: z.enum(['bar', 'line']),
  points: z.array(ChartPoint).min(1).max(MAX_CHART_POINTS),
  /** Fraction of the safe area's width. */
  width: z.number().min(0.05).max(2),
  /** Height of the plot in px, without the labels. */
  height: z.number().min(40).max(1600),
  color: z.string().min(1),
  /** Colour of the values and labels. */
  labelColor: z.string().min(1),
})
export type ChartElement = z.infer<typeof ChartElement>

export const MAX_CAROUSEL_PHOTOS = 8

/** Photos on a ring that turns in 3D: the nearest is largest and brightest. */
export const CarouselElement = z.object({
  ...Placed,
  type: z.literal('carousel'),
  assetIds: z.array(z.string()).max(MAX_CAROUSEL_PHOTOS),
  /** Width of one photo, as a fraction of the safe area's width. Photos are 4:5. */
  width: z.number().min(0.05).max(2),
  /** Corner radius in px. */
  radius: z.number().min(0),
  speed: z.enum(SPEEDS),
})
export type CarouselElement = z.infer<typeof CarouselElement>

export const MAX_GRID_PHOTOS = 9
export const GRID_ANIMATIONS = ['pop', 'fade', 'flip'] as const

/** Photos in square cells, entering one after another. */
export const GridElement = z.object({
  ...Placed,
  type: z.literal('grid'),
  assetIds: z.array(z.string()).max(MAX_GRID_PHOTOS),
  columns: z.number().int().min(1).max(4),
  /** Fraction of the safe area's width, for the whole grid. */
  width: z.number().min(0.05).max(2),
  /** Space between cells in px. */
  gap: z.number().min(0),
  /** Corner radius in px. */
  radius: z.number().min(0),
  animation: z.enum(GRID_ANIMATIONS),
})
export type GridElement = z.infer<typeof GridElement>

export const Element = z.discriminatedUnion('type', [TextElement, ImageElement, IconElement, ProgressElement, ChartElement, CarouselElement, GridElement])
export type Element = z.infer<typeof Element>

export const SLIDE_MIN_SECONDS = 1
export const SLIDE_MAX_SECONDS = 15

export const MAX_BACKGROUND_COLORS = 4

/** Looping effects drawn over a card's background (see render/background.ts). */
export const BACKGROUND_EFFECTS = ['grain', 'ripple'] as const

/** One colour of a background gradient, at its place along it. */
export const ColorStop = z.object({
  /** Any CSS colour. */
  color: z.string().min(1),
  /** 0 = start of the gradient (or its centre, for radial), 1 = end. */
  at: z.number().min(0).max(1),
})
export type ColorStop = z.infer<typeof ColorStop>

/**
 * A card's background: a linear or radial gradient (one colour = solid) that
 * slowly turns and breathes, or a photo over it, plus effects on top.
 */
export const Background = z.object({
  kind: z.enum(['linear', 'radial']),
  colors: z.array(ColorStop).min(1).max(MAX_BACKGROUND_COLORS),
  /** Degrees, for linear; 180 runs from the top to the bottom. */
  angle: z.number(),
  turn: z.enum(SPEEDS),
  breathe: z.enum(SPEEDS),
  /** Asset id of a photo that fills the card, cropped to cover it; null shows the colours. */
  photo: z.string().nullable(),
  /** How much the photo is darkened: 0 to 1. */
  dim: z.number().min(0).max(1),
  effects: z.array(z.enum(BACKGROUND_EFFECTS)),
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
/** Most elements one card can hold. */
export const MAX_ELEMENTS = 20

export const SCHEMA_VERSION = 6

export const Project = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  size: z.enum(['9:16', '4:5', '1:1']),
  slides: z.array(Slide).min(1),
  music: Music.nullable(),
})
export type Project = z.infer<typeof Project>
