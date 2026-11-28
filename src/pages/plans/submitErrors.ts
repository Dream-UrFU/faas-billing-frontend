import { ApiError } from '../../shared/api/client'
import type { RateFormValues } from './rateForm'

/**
 * Ошибки бэкенда по полям формы. valid_from в форме нет как поля:
 * при своей дате ошибку показываем у неё, иначе — у выбора начала.
 */
export function formErrorsFromApi(
  error: unknown,
  values: RateFormValues,
): Record<string, string> | null {
  if (!(error instanceof ApiError)) return null
  const fields = error.fieldErrors()
  if (!Object.keys(fields).length) return null
  const mapped: Record<string, string> = {}
  for (const [field, message] of Object.entries(fields)) {
    if (field === 'valid_from')
      mapped[values.start === 'custom' ? 'custom_from' : 'valid_from'] = message
    else mapped[field] = message
  }
  return mapped
}
