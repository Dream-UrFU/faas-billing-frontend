/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Адрес API без /v1. Пусто — тот же origin (в разработке прокси Vite). */
  readonly VITE_API_URL?: string
  /** "false" выключает моки MSW. */
  readonly VITE_API_MOCKS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
