import type { EventStatus, JournalEvent } from '../../shared/api/types'

export const STATUS_OPTIONS: { value: EventStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'accepted', label: 'Принято' },
  { value: 'duplicate', label: 'Дубли' },
  { value: 'rejected', label: 'Отклонено' },
]

/** Значок статуса. Конфликт — дубль с другими данными, его выделяем отдельно. */
export function statusBadge(event: Pick<JournalEvent, 'status' | 'reason_code'>) {
  if (event.status === 'accepted') return { label: 'принято', color: 'green' }
  if (event.status === 'duplicate') {
    return event.reason_code === 'conflict'
      ? { label: 'конфликт', color: 'orange' }
      : { label: 'дубль', color: 'yellow' }
  }
  return { label: 'отклонено', color: 'red' }
}

/** Короткая подпись кода причины. Неизвестный код показываем как есть (контракт, раздел 12). */
const REASON_CODES: Record<string, string> = {
  duplicate: 'повтор',
  conflict: 'тот же id, другие данные',
  invalid_field: 'ошибка в поле',
  too_old: 'старше 30 дней',
  in_future: 'из будущего',
  no_plan_version: 'нет действующего тарифа',
}

export function reasonCodeLabel(code: string): string {
  return REASON_CODES[code] ?? code
}
