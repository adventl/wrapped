/** The ways a Text element can enter, with their names in the editor. */
export const TEXT_ANIMATIONS = {
  rise: 'Rise (whole text)',
  fadeLetters: 'Fade in by letter',
  riseWords: 'Rise by word',
  popLetters: 'Pop by letter',
  typewriter: 'Typewriter',
  scramble: 'Scramble',
  countUp: 'Count up',
  beads: 'Beads fall in',
} as const

export type TextAnimation = keyof typeof TEXT_ANIMATIONS

export const TEXT_ANIMATION_IDS = Object.keys(TEXT_ANIMATIONS) as [TextAnimation, ...TextAnimation[]]
