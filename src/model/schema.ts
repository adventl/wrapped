import { z } from 'zod'

export const SIZES = {
  '9:16': { width: 1080, height: 1920, label: 'Stories and Reels' },
  '4:5': { width: 1080, height: 1350, label: 'Feed portrait' },
  '1:1': { width: 1080, height: 1080, label: 'Feed square' },
} as const

export type SizeId = keyof typeof SIZES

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
})
export type MetricSlide = z.infer<typeof MetricSlide>

// Later slide types join this union (Ranking, Animation...).
export const Slide = z.discriminatedUnion('type', [MetricSlide])
export type Slide = z.infer<typeof Slide>

/** Optional title card before the slides. */
export const Intro = z.object({
  enabled: z.boolean(),
  title: z.string(),
  subtitle: z.string(),
  handle: z.string(),
  year: z.string(),
})
export type Intro = z.infer<typeof Intro>

/** Optional closing card after the slides. */
export const Outro = z.object({
  enabled: z.boolean(),
  line: z.string(),
  handle: z.string(),
})
export type Outro = z.infer<typeof Outro>

/** Bump when the shape changes, and add a step to model/migrations.ts. */
export const SCHEMA_VERSION = 2

export const Project = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  size: z.enum(['9:16', '4:5', '1:1']),
  themeId: z.string(),
  intro: Intro,
  slides: z.array(Slide).min(1),
  outro: Outro,
})
export type Project = z.infer<typeof Project>
