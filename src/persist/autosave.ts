import { get, set } from 'idb-keyval'
import { loadAssets, pruneAssets } from '../assets/assets'
import { projectAssets } from '../assets/projectAssets'
import { loadProject } from '../model/migrations'
import { resetHistory, useStory } from '../store'

const PROJECT_KEY = 'project'
const AUTOSAVE_DELAY_MS = 1000

/**
 * Puts the last autosaved project and its images back, if there is one, and
 * deletes stored images it no longer uses. Starts a fresh undo history.
 */
export async function restoreProject(): Promise<void> {
  try {
    const saved = await get(PROJECT_KEY)
    if (!saved) return
    const project = loadProject(saved)
    const ids = projectAssets(project)
    await loadAssets(ids)
    await pruneAssets(ids)
    useStory.getState().setProject(project)
    resetHistory()
  } catch (error) {
    console.warn('Could not restore the autosaved project; starting from the sample.', error)
  }
}

/** Saves the project to IndexedDB about a second after the last change, and when the page is hidden. */
export function startAutosave(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  const save = () => {
    clearTimeout(timer)
    timer = undefined
    set(PROJECT_KEY, useStory.getState().project).catch((error) => console.warn('Autosave failed.', error))
  }
  const flush = () => timer !== undefined && save()

  const unsubscribe = useStory.subscribe((s, prev) => {
    if (s.project === prev.project) return
    clearTimeout(timer)
    timer = setTimeout(save, AUTOSAVE_DELAY_MS)
  })
  window.addEventListener('pagehide', flush)
  return () => {
    unsubscribe()
    window.removeEventListener('pagehide', flush)
    flush()
  }
}
