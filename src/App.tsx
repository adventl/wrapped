import { Configuration } from './ui/Configuration'
import { ExportPanel } from './ui/ExportPanel'
import { Preview } from './ui/Preview'
import { Timeline } from './ui/Timeline'
import { TopBar } from './ui/TopBar'

export default function App() {
  return (
    <div className="app">
      <TopBar />
      <main className="workspace">
        <Timeline />
        <section className="panel card-preview" aria-labelledby="card-preview-heading">
          <h2 id="card-preview-heading">Card Preview</h2>
          <Preview />
          <ExportPanel />
        </section>
        <Configuration />
      </main>
    </div>
  )
}
