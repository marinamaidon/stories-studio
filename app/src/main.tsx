import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'

// Check the deployed version whenever the installed app starts or returns to foreground.
// The PWA plugin activates a new worker and reloads the app when an update is found.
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
