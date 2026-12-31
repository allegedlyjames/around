import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AppProvider } from './state'
import './styles/app.css'

/* Keeps the app opening without a connection. Only in the published app, never while developing. */
if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => undefined)

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root')
/* No other site may put the published app inside a frame and trick people into tapping it. */
if (import.meta.env.PROD && window.top !== window.self) throw new Error('around does not run inside another page')
createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <AppProvider>
        <App />
      </AppProvider>
    </ErrorBoundary>
  </StrictMode>,
)
