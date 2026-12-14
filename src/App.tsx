import { SIZES, type SizeId } from './model/schema'
import { useShallow } from 'zustand/react/shallow'
import { useStory } from './store'
import { themes } from './themes'
import { Editor } from './ui/Editor'
import { ExportPanel } from './ui/ExportPanel'
import { Preview } from './ui/Preview'

export default function App() {
  // Select only what this component uses, so playback ticks don't re-render it.
  const { size, themeId, setSize, setTheme } = useStory(
    useShallow((s) => ({ size: s.project.size, themeId: s.project.themeId, setSize: s.setSize, setTheme: s.setTheme })),
  )

  return (
    <div className="app">
      <header className="topbar">
        <h1>Wrapped story generator</h1>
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
      </header>
      <main className="workspace">
        <div className="stage-column">
          <Preview />
          <ExportPanel />
        </div>
        <Editor />
      </main>
    </div>
  )
}
