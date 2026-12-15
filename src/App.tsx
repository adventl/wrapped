import { Card, ScrollArea, Stack } from '@mantine/core'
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
          <ScrollArea className="panel-scroll" offsetScrollbars="present">
            <Stack>
              <PanelTitle id="card-preview-heading">Card Preview</PanelTitle>
              <Preview />
              <ExportPanel />
            </Stack>
          </ScrollArea>
        </Card>
        <Configuration />
      </main>
    </div>
  )
}
