/**
 * Правило имени функции из контракта (эндпоинт 5): 1–63 символа, строчные
 * латинские буквы, цифры и дефис, начинается с буквы или цифры. Бэкенд проверяет
 * то же самое; здесь проверяем заранее, чтобы подсказать до отправки.
 */
export const FUNCTION_NAME_MAX = 63
const NAME_RE = /^[a-z0-9][a-z0-9-]*$/

/** Текст ошибки для поля или null, если имя подходит. */
export function validateFunctionName(raw: string): string | null {
  const name = raw.trim()
  if (!name) return 'Введите название функции'
  if (name.length > FUNCTION_NAME_MAX) return `Не длиннее ${FUNCTION_NAME_MAX} символов`
  if (/[A-Z]/.test(name)) return 'Только строчные буквы: resize-image, а не Resize-Image'
  if (name.startsWith('-')) return 'Начните с буквы или цифры'
  if (!NAME_RE.test(name)) return 'Только латинские буквы, цифры и дефис, без пробелов'
  return null
}
