import { Editor } from './ui/Editor'
import { ExportPanel } from './ui/ExportPanel'
import { Preview } from './ui/Preview'
import { TopBar } from './ui/TopBar'

export default function App() {
  return (
    <div className="app">
      <TopBar />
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
