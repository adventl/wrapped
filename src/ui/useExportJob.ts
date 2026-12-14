import { useRef, useState } from 'react'
import { downloadBlob } from '../export/download'
import { isAbort, type JobControl } from '../export/job'

export interface JobState {
  label: string
  done: number
  total: number
  startedAt: number
}

export interface ExportResult {
  blob: Blob
  filename: string
}

/** Runs one export at a time with progress, cancel and a screen wake lock, then downloads the result. */
export function useExportJob() {
  const [job, setJob] = useState<JobState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ExportResult | null>(null)
  const controller = useRef<AbortController | null>(null)

  async function run(label: string, work: (control: JobControl) => Promise<ExportResult>) {
    if (controller.current) return
    const abort = new AbortController()
    controller.current = abort
    setError(null)
    setResult(null)
    setJob({ label, done: 0, total: 1, startedAt: performance.now() })
    // Keep the screen on: some phones pause a tab whose screen locks.
    const wakeLock = await navigator.wakeLock?.request('screen').catch(() => null)
    try {
      const out = await work({
        signal: abort.signal,
        onProgress: (done, total) => setJob((j) => j && { ...j, done, total }),
      })
      downloadBlob(out.blob, out.filename)
      setResult(out)
    } catch (e) {
      if (!isAbort(e)) setError(e instanceof Error ? e.message : String(e))
    } finally {
      await wakeLock?.release().catch(() => {})
      controller.current = null
      setJob(null)
    }
  }

  return { job, error, result, run, cancel: () => controller.current?.abort() }
}

export function timeLeft(job: JobState, now: number): string {
  if (job.done === 0) return 'Estimating time left…'
  const perFrame = (now - job.startedAt) / job.done
  const seconds = Math.ceil((perFrame * (job.total - job.done)) / 1000)
  return seconds < 60 ? `About ${seconds} s left` : `About ${Math.ceil(seconds / 60)} min left`
}
