import { createTheme, MantineProvider } from '@mantine/core'
import '@mantine/core/styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted fonts (OFL, and Nexon's licence for Maplestory in fonts.css), bundled so
// the app makes no third-party requests. A font file only downloads once it's used.
import '@fontsource/archivo/400.css'
import '@fontsource/archivo/800.css'
import '@fontsource/bebas-neue/400.css'
import '@fontsource/figtree/400.css'
import '@fontsource/figtree/800.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/800.css'
import '@fontsource/playfair-display/400.css'
import '@fontsource/playfair-display/800.css'
import '@fontsource/poppins/400.css'
import '@fontsource/poppins/800.css'
// Twemoji as one colour font (OFL; graphics CC-BY 4.0), so emoji look the same on every device.
import 'twemoji-colr-font/twemoji.css'
import './fonts.css'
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
