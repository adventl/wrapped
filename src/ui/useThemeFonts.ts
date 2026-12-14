import { useEffect, useState } from 'react'
import { loadThemeFonts } from '../themes'
import type { Theme } from '../themes/schema'

/** Loads the theme's fonts; true once canvas text can use them. */
export function useThemeFonts(theme: Theme): boolean {
  const [loadedFor, setLoadedFor] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    loadThemeFonts(theme).then(() => !cancelled && setLoadedFor(theme.id))
    return () => {
      cancelled = true
    }
  }, [theme])

  return loadedFor === theme.id
}
