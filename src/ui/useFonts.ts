import { useEffect, useState } from 'react'
import type { Slide } from '../model/schema'
import { loadFonts, usedFonts } from '../render/elements'

/** Loads the fonts the slides use; true once canvas text can use them. */
export function useFonts(slides: Slide[]): boolean {
  // A string, so the effect reruns only when the set of fonts changes.
  const key = usedFonts(slides).join('\n')
  const [loaded, setLoaded] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    loadFonts(key ? key.split('\n') : []).then(() => !cancelled && setLoaded(key))
    return () => {
      cancelled = true
    }
  }, [key])

  return loaded === key
}
