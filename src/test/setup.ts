import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'
import { resetSession } from '../shared/session/session'

afterEach(() => {
  cleanup()
  localStorage.clear()
  resetSession()
})

// Экраны грузятся лениво, а моки отвечают с задержкой: секунды по умолчанию мало на медленном CI.
configure({ asyncUtilTimeout: 3000 })

// jsdom не умеет matchMedia и ResizeObserver, а Mantine их использует.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
})

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver
