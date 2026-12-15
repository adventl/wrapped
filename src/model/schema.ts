import { z } from 'zod'

export const SIZES = {
  '9:16': { width: 1080, height: 1920, label: 'Stories and Reels' },
  '4:5': { width: 1080, height: 1350, label: 'Feed portrait' },
  '1:1': { width: 1080, height: 1080, label: 'Feed square' },
} as const

export type SizeId = keyof typeof SIZES

/**
 * How far the user dragged each element of a card from its default place, by
 * element key (see the draw code for the keys). x is a fraction of the safe
 * area's width and y of its height, so a position carries over to the other sizes.
 * Missing = not moved.
 */
export const Offsets = z.record(z.string(), z.object({ x: z.number(), y: z.number() }))
export type Offsets = z.infer<typeof Offsets>

export const ValueFormat = z.enum(['plain', 'thousands', 'millions', 'percent'])
export type ValueFormat = z.infer<typeof ValueFormat>

export const MetricSlide = z.object({
  id: z.string(),
  type: z.literal('metric'),
  /** Seconds, 3 to 5. */
  duration: z.number().min(3).max(5),
  /** Null means "not filled in yet": the slide renders a placeholder. */
  value: z.number().nullable(),
  format: ValueFormat,
  metricName: z.string(),
  text: z.string(),
  prefix: z.string(),
  suffix: z.string(),
  label: z.string(),
  /** Optional photo: a card with the stat, or the full background behind a theme overlay. */
  image: z
    .object({
      assetId: z.string(),
      placement: z.enum(['card', 'background']),
    })
    .nullable(),
  offsets: Offsets,
})
export type MetricSlide = z.infer<typeof MetricSlide>

export const RankingItem = z.object({
  id: z.string(),
  label: z.string(),
  value: z.number().nullable(),
  imageId: z.string().nullable(),
})
export type RankingItem = z.infer<typeof RankingItem>

export const RANKING_MIN_ITEMS = 3
export const RANKING_MAX_ITEMS = 10

export const RankingSlide = z.object({
  id: z.string(),
  type: z.literal('ranking'),
  /** Seconds, 3 to 5. The slide stretches beyond this to fit its reveal (see slides/ranking.ts). */
  duration: z.number().min(3).max(5),
  title: z.string(),
  /** In rank order: the first item is #1. */
  items: z.array(RankingItem).min(RANKING_MIN_ITEMS).max(RANKING_MAX_ITEMS),
  /** topDown reveals #1 first; countdown reveals last place first and ends on #1. */
  order: z.enum(['topDown', 'countdown']),
  layout: z.enum(['list', 'bars', 'grid']),
  format: ValueFormat,
  offsets: Offsets,
})
export type RankingSlide = z.infer<typeof RankingSlide>

// Later slide types join this union (Animation...).
export const Slide = z.discriminatedUnion('type', [MetricSlide, RankingSlide])
export type Slide = z.infer<typeof Slide>

/** Optional title card before the slides. */
export const Intro = z.object({
  enabled: z.boolean(),
  title: z.string(),
  subtitle: z.string(),
  handle: z.string(),
  year: z.string(),
  offsets: Offsets,
})
export type Intro = z.infer<typeof Intro>

/** Optional closing card after the slides. */
export const Outro = z.object({
  enabled: z.boolean(),
  line: z.string(),
  handle: z.string(),
  offsets: Offsets,
})
export type Outro = z.infer<typeof Outro>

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
export const SCHEMA_VERSION = 3

export const Project = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  size: z.enum(['9:16', '4:5', '1:1']),
  themeId: z.string(),
  intro: Intro,
  slides: z.array(Slide).min(1),
  outro: Outro,
  music: Music.nullable(),
})
export type Project = z.infer<typeof Project>
