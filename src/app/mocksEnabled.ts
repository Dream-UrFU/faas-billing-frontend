/**
 * Включать ли моки MSW. Явное VITE_API_MOCKS побеждает, без него моки работают
 * только в dev-сервере: сборка для деплоя ходит в настоящий бэкенд.
 */
export function mocksEnabled(flag: string | undefined, dev: boolean): boolean {
  if (flag === 'true') return true
  if (flag === 'false') return false
  return dev
}
