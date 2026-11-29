/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    build: { target: 'es2023' },
    server: {
      port: 5173,
      // С выключенными моками запросы /v1 уходят на бэкенд.
      proxy: {
        '/v1': { target: env.API_PROXY_TARGET || 'http://localhost:8000', changeOrigin: true },
      },
    },
    test: {
      environment: 'jsdom',
      // e2e/ — тесты Playwright, их запускает npm run e2e.
      include: ['src/**/*.test.{ts,tsx}'],
      environmentOptions: { jsdom: { url: 'http://localhost/' } },
      // В тестах fetch идёт из Node, ему нужен абсолютный адрес.
      env: { VITE_API_URL: 'http://localhost' },
      setupFiles: ['./src/test/setup.ts'],
      css: true,
    },
  }
})
