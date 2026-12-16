import { useEffect, useState } from 'react'
import type { Slide } from '../model/schema'
import { drawNeeds, prepareToDraw } from '../render/elements'

/** Loads the fonts and icons the slides use; true once they can be drawn. */
export function useDrawReady(slides: Slide[]): boolean {
  const needs = drawNeeds(slides)
  const [ready, setReady] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    prepareToDraw(needs).then(() => !cancelled && setReady(needs))
    return () => {
      cancelled = true
    }
  }, [needs])

  return ready === needs
}
