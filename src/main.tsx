import { createTheme, MantineProvider } from '@mantine/core'
import '@mantine/core/styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted fonts (OFL), bundled so the app makes no third-party requests.
import '@fontsource/archivo-black/400.css'
import '@fontsource/inter/300.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/800.css'
import './index.css'
import App from './App.tsx'
import { restoreProject, startAutosave } from './persist/autosave'

const theme = createTheme({ fontFamily: 'Inter, system-ui, sans-serif' })

// Restore before the first render, so the sample doesn't flash and isn't undoable.
await restoreProject()
startAutosave()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={theme} forceColorScheme="dark">
      <App />
    </MantineProvider>
  </StrictMode>,
)
