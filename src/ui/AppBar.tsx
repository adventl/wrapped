import { ActionIcon, Alert, Button, Menu, Modal, Text, Tooltip, useMantineTheme } from '@mantine/core'
import { useDisclosure, useFileDialog, useMediaQuery } from '@mantine/hooks'
import { IconArrowBackUp, IconArrowForwardUp, IconCheck, IconDownload, IconMenu2 } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import { assetFiles, putAsset } from '../assets/assets'
import { projectAssets } from '../assets/projectAssets'
import { downloadBlob } from '../export/download'
import { blankProject, sampleProject } from '../model/sample'
import { SIZES, type SizeId } from '../model/schema'
import { decodeProjectFile, encodeProjectFile, PROJECT_EXTENSION } from '../persist/projectFile'
import { redo, undo, useStory } from '../store'
import { ExportPanel } from './ExportPanel'
import { MusicPanel } from './MusicPanel'

function isTextField(el: EventTarget | null): boolean {
  return el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

/** Desktop: a narrow rail on the left. Phone: a thin bar at the top. */
export function AppBar() {
  // Below Mantine's md breakpoint, as in index.css.
  const { breakpoints } = useMantineTheme()
  const phone = !useMediaQuery(`(min-width: ${breakpoints.md})`, false, { getInitialValueInEffect: false })
  // Select only what this component uses, so playback ticks don't re-render it.
  const { size, setSize, setProject } = useStory(
    useShallow((s) => ({
      size: s.project.size,
      setSize: s.setSize,
      setProject: s.setProject,
    })),
  )
  const canUndo = useStore(useStory.temporal, (s) => s.pastStates.length > 0)
  const canRedo = useStore(useStory.temporal, (s) => s.futureStates.length > 0)
  const [fileError, setFileError] = useState<string | null>(null)
  const [musicOpen, music] = useDisclosure(false)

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

  const open = async (file: File | undefined) => {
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

  // Resets on open, so opening the same file again still works.
  const fileDialog = useFileDialog({
    multiple: false,
    accept: `${PROJECT_EXTENSION},application/zip`,
    resetOnOpen: true,
    onChange: (files) => open(files?.[0]),
  })

  const tip = phone ? 'bottom' : 'right'
  const iconButton = (label: string, icon: React.ReactNode, onClick: () => void, disabled = false) => (
    <Tooltip label={label} position={tip}>
      <ActionIcon variant="subtle" color="gray" size="lg" onClick={onClick} disabled={disabled} aria-label={label}>
        {icon}
      </ActionIcon>
    </Tooltip>
  )

  const menu = (
    <Menu position={phone ? 'bottom-end' : 'right-start'}>
      <Menu.Target>
        <ActionIcon variant="subtle" color="gray" size="lg" aria-label="Menu">
          <IconMenu2 />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item onClick={() => setProject(blankProject())}>New</Menu.Item>
        <Menu.Item onClick={() => setProject(sampleProject())}>Sample</Menu.Item>
        <Menu.Item onClick={fileDialog.open}>Open…</Menu.Item>
        <Menu.Item onClick={save}>Save</Menu.Item>
        <Menu.Divider />
        <Menu.Item onClick={music.open}>Music…</Menu.Item>
        <Menu.Divider />
        <Menu.Label>Size</Menu.Label>
        {Object.entries(SIZES).map(([id, s]) => (
          <Menu.Item key={id} onClick={() => setSize(id as SizeId)} rightSection={id === size && <IconCheck size={16} />}>
            {id} · {s.label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
  const undoButton = iconButton('Undo (Ctrl+Z)', <IconArrowBackUp />, undo, !canUndo)
  const redoButton = iconButton('Redo (Ctrl+Shift+Z)', <IconArrowForwardUp />, redo, !canRedo)
  const mark = <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={phone ? 24 : 30} height={phone ? 24 : 30} />

  return (
    <>
      {phone ? (
        <header className="app-bar">
          {mark}
          <Text component="h1" fw={700} mr="auto">
            Wrapped
          </Text>
          {undoButton}
          {redoButton}
          <ExportPanel position="bottom-end">
            <Button size="compact-sm">Export</Button>
          </ExportPanel>
          {menu}
        </header>
      ) : (
        <nav className="app-rail" aria-label="Wrapped story generator">
          {mark}
          {menu}
          {undoButton}
          {redoButton}
          <ExportPanel position="right-end">
            <Tooltip label="Export" position="right">
              <ActionIcon size={40} aria-label="Export">
                <IconDownload size={20} />
              </ActionIcon>
            </Tooltip>
          </ExportPanel>
        </nav>
      )}
      <Modal opened={musicOpen} onClose={music.close} title="Music">
        <MusicPanel />
      </Modal>
      {fileError && (
        <Alert color="red" withCloseButton onClose={() => setFileError(null)} className="file-error">
          Couldn't open the file: {fileError}
        </Alert>
      )}
    </>
  )
}
