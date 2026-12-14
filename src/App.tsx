import { Card } from '@mantine/core'
import { Configuration } from './ui/Configuration'
import { ExportPanel } from './ui/ExportPanel'
import { PanelTitle } from './ui/PanelTitle'
import { Preview } from './ui/Preview'
import { Timeline } from './ui/Timeline'
import { TopBar } from './ui/TopBar'

export default function App() {
  return (
    <div className="app">
      <TopBar />
      <main className="workspace">
        <Timeline />
        <Card component="section" withBorder radius="md" className="panel card-preview" aria-labelledby="card-preview-heading">
          <PanelTitle id="card-preview-heading">Card Preview</PanelTitle>
          <Preview />
          <ExportPanel />
        </Card>
        <Configuration />
      </main>
    </div>
  )
}
