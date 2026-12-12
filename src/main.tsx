import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted fonts (OFL), bundled so the app makes no third-party requests.
import '@fontsource/archivo-black/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/800.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
