import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'

/**
 * Моки включены, пока бэкенд не готов. Выключить: VITE_API_MOCKS=false в .env.local,
 * тогда запросы на /v1 уйдут на бэкенд через прокси Vite.
 */
async function enableMocks() {
  if (import.meta.env.VITE_API_MOCKS === 'false') return
  const { worker } = await import('./mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass', quiet: import.meta.env.PROD })
}

await enableMocks()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
