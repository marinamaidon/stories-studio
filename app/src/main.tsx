/// <reference types="vite-plugin-pwa/client" />
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'

// Check for a new deployed version when the installed app opens or returns to foreground.
registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return

    void registration.update()

    const checkForUpdate = () => {
      if (document.visibilityState === 'visible') {
        void registration.update()
      }
    }

    window.addEventListener('pageshow', checkForUpdate)
    document.addEventListener('visibilitychange', checkForUpdate)
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
