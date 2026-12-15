import { Configuration } from './ui/Configuration'
import { Preview } from './ui/Preview'
import { Timeline } from './ui/Timeline'
import { TopBar } from './ui/TopBar'

export default function App() {
  return (
    <div className="app">
      <TopBar />
      <main className="workspace">
        <Timeline />
        <Preview />
        <Configuration />
      </main>
    </div>
  )
}
