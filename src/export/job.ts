/** Reports how many of the total frames are done. */
export type OnProgress = (done: number, total: number) => void

export interface JobControl {
  onProgress: OnProgress
  signal: AbortSignal
}

/** Lets the browser paint (progress bar) and handle input (Cancel) during a long export loop. */
export function yieldToUi(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

export function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}
