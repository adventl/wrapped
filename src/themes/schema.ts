import { z } from 'zod'

const Color = z.string().min(1)

export const Theme = z.object({
  id: z.string(),
  name: z.string(),
  colors: z.object({
    /** Each slide picks a gradient from this list by its position, so slides vary. */
    backgrounds: z
      .array(
        z.object({
          kind: z.enum(['solid', 'linear']),
          stops: z.array(Color).min(1),
          /** Degrees, for linear gradients. */
          angle: z.number().default(160),
        }),
      )
      .min(1),
    /** Slowly rotates linear gradients over a slide, in degrees per second. 0 = static. */
    backgroundDrift: z.number().default(0),
    text: Color,
    muted: Color,
    accent: Color,
    placeholder: Color,
    /** Laid over background photos so text stays readable. */
    overlay: Color.default('rgba(0,0,0,0.45)'),
  }),
  type: z.object({
    displayFamily: z.string(),
    displayWeight: z.number(),
    bodyFamily: z.string(),
    bodyWeight: z.number(),
    bodyStrongWeight: z.number(),
    /** Sizes in px at 1080 px canvas width. */
    scale: z.object({
      label: z.number(),
      value: z.number(),
      name: z.number(),
      text: z.number(),
    }),
    labelUppercase: z.boolean().default(true),
  }),
  motion: z.object({
    easing: z.enum(['linear', 'easeOutCubic', 'easeOutQuart']),
    countUpSeconds: z.number().positive(),
    transition: z.enum(['none', 'fade']),
    transitionSeconds: z.number().min(0),
  }),
  /** Per-slide-type tweaks. */
  overrides: z
    .object({
      ranking: z.object({ firstAccent: Color.optional() }).optional(),
    })
    .default({}),
  decoration: z.object({
    kind: z.enum(['none', 'blobs']),
    count: z.number().int().min(0).default(0),
    color: Color.default('rgba(255,255,255,0.12)'),
  }),
})

export type Theme = z.infer<typeof Theme>
