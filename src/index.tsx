import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import 'assets/global.css'

import { registerSW } from 'virtual:pwa-register'

// Replaces the old CRA service worker at the same URL and activates updates immediately,
// so students never get stuck on a stale cached build again.
if (import.meta.env.PROD) registerSW({ immediate: true })

import { InitializeGoogleAnalytics } from 'services/analytics'

if (!window.location.href.includes('localhost')) {
  InitializeGoogleAnalytics()
  console.log('GA initialized.')
} else {
  console.log('Under local development environment. Analytics are off.')
}

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement)
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
