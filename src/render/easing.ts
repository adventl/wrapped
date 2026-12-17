export const easings = {
  linear: (x: number) => x,
  easeOutCubic: (x: number) => 1 - Math.pow(1 - x, 3),
  easeOutQuart: (x: number) => 1 - Math.pow(1 - x, 4),
  /** Overshoots a little, then settles: a bounce. */
  easeOutBack: (x: number) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2),
}
export type EasingName = keyof typeof easings

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)

/** Progress 0..1 of a segment that starts at `start` and lasts `dur` seconds. */
export function progress(t: number, start: number, dur: number): number {
  return dur <= 0 ? (t >= start ? 1 : 0) : clamp01((t - start) / dur)
}

/**
 * Numbers counting toward a value: they race through most of the range, then
 * slow down to land on the target (87.5% at 30% of the time).
 */
export const countEase = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x))
