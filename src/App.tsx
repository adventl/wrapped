import { Configuration } from './ui/Configuration'
import { Preview } from './ui/Preview'
import { Timeline } from './ui/Timeline'
import { AppBar } from './ui/AppBar'

export default function App() {
  return (
    <div className="app">
      <AppBar />
      <main className="workspace">
        <Timeline />
        <Preview />
        <Configuration />
      </main>
    </div>
  )
}
