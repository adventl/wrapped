import { useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import { assetFiles, putAsset } from '../assets/assets'
import { projectAssets } from '../assets/projectAssets'
import { downloadBlob } from '../export/download'
import { blankProject, sampleProject } from '../model/sample'
import { SIZES, type SizeId } from '../model/schema'
import { decodeProjectFile, encodeProjectFile, PROJECT_EXTENSION } from '../persist/projectFile'
import { redo, undo, useStory } from '../store'
import { themes } from '../themes'

function isTextField(el: EventTarget | null): boolean {
  return el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

export function TopBar() {
  // Select only what this component uses, so playback ticks don't re-render it.
  const { size, themeId, setSize, setTheme, setProject } = useStory(
    useShallow((s) => ({
      size: s.project.size,
      themeId: s.project.themeId,
      setSize: s.setSize,
      setTheme: s.setTheme,
      setProject: s.setProject,
    })),
  )
  const canUndo = useStore(useStory.temporal, (s) => s.pastStates.length > 0)
  const canRedo = useStore(useStory.temporal, (s) => s.futureStates.length > 0)
  const fileInput = useRef<HTMLInputElement>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  // Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z (or Ctrl+Y), except in text fields, which keep their own undo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || isTextField(e.target)) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) undo()
      else if ((key === 'z' && e.shiftKey) || key === 'y') redo()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const save = async () => {
    const { project } = useStory.getState()
    const bytes = encodeProjectFile(project, await assetFiles(projectAssets(project)))
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/zip' }), `story${PROJECT_EXTENSION}`)
  }

  const open = async (file: File) => {
    setFileError(null)
    try {
      const { project, assets } = decodeProjectFile(new Uint8Array(await file.arrayBuffer()))
      await Promise.all(assets.map((a) => putAsset(a.id, new Blob([a.bytes as BlobPart], { type: a.type }))))
      setProject(project)
    } catch (e) {
      setFileError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <header className="topbar">
      <h1>Wrapped story generator</h1>
      <div className="toolbar" role="toolbar" aria-label="Story">
        <button onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
          Undo
        </button>
        <button onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
          Redo
        </button>
        <button onClick={() => setProject(blankProject())}>New</button>
        <button onClick={() => setProject(sampleProject())}>Sample</button>
        <button onClick={() => fileInput.current?.click()}>Open…</button>
        <button onClick={save}>Save</button>
        <input
          ref={fileInput}
          type="file"
          accept={`${PROJECT_EXTENSION},application/zip`}
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) open(file)
          }}
        />
      </div>
      <label>
        Size
        <select value={size} onChange={(e) => setSize(e.target.value as SizeId)}>
          {Object.entries(SIZES).map(([id, s]) => (
            <option key={id} value={id}>
              {id} · {s.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Theme
        <select value={themeId} onChange={(e) => setTheme(e.target.value)}>
          {themes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      {fileError && (
        <p className="notice error" role="alert">
          Couldn't open the file: {fileError}
        </p>
      )}
    </header>
  )
}
