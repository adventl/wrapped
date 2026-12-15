import { Alert, Button, FileButton, Group, Select, Title } from '@mantine/core'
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
import { ExportPanel } from './ExportPanel'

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
  // Clears the file input after each pick, so opening the same file again still works.
  const resetFile = useRef<() => void>(null)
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

  const open = async (file: File | null) => {
    resetFile.current?.()
    if (!file) return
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
    <Group component="header" className="topbar" gap="sm" px="lg" py="sm">
      <Title order={1} fz="lg" mr="auto">
        Wrapped story generator
      </Title>
      <Group gap="xs" role="toolbar" aria-label="Story">
        <Button variant="default" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
          Undo
        </Button>
        <Button variant="default" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
          Redo
        </Button>
        <Button variant="default" onClick={() => setProject(blankProject())}>
          New
        </Button>
        <Button variant="default" onClick={() => setProject(sampleProject())}>
          Sample
        </Button>
        <FileButton onChange={open} accept={`${PROJECT_EXTENSION},application/zip`} resetRef={resetFile}>
          {(props) => (
            <Button {...props} variant="default">
              Open…
            </Button>
          )}
        </FileButton>
        <Button variant="default" onClick={save}>
          Save
        </Button>
        <ExportPanel />
      </Group>
      <Select
        label="Size"
        allowDeselect={false}
        value={size}
        onChange={(id) => id && setSize(id)}
        data={Object.entries(SIZES).map(([id, s]) => ({ value: id as SizeId, label: `${id} · ${s.label}` }))}
      />
      <Select
        label="Theme"
        allowDeselect={false}
        value={themeId}
        onChange={(id) => id && setTheme(id)}
        data={themes.map((t) => ({ value: t.id, label: t.name }))}
      />
      {fileError && (
        <Alert color="red" w="100%">
          Couldn't open the file: {fileError}
        </Alert>
      )}
    </Group>
  )
}
