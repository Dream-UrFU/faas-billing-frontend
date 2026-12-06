import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { mocksEnabled } from './app/mocksEnabled'

/**
 * Моки MSW: в dev-сервере включены по умолчанию (выключить: VITE_API_MOCKS=false
 * в .env.local, тогда /v1 уйдёт на бэкенд через прокси Vite). В сборке для деплоя
 * выключены, иначе вместо настоящих данных покажутся демо-данные. Демо-сборка
 * на моках: VITE_API_MOCKS=true npm run build.
 */
async function enableMocks() {
  if (!mocksEnabled(import.meta.env.VITE_API_MOCKS, import.meta.env.DEV)) return
  const { worker } = await import('./mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass', quiet: import.meta.env.PROD })
}

await enableMocks()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
