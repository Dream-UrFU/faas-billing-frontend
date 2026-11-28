import type { ColdStartPolicy, InvoiceLineType, InvoiceUnit } from '../../shared/api/types'

/** Подписи строк счёта, в порядке разбивки стоимости. */
export const LINE_LABELS: Record<InvoiceLineType, string> = {
  calls: 'Вызовы',
  duration: 'Время исполнения',
  memory: 'Память',
  cpu: 'CPU',
  cold_start: 'Cold start',
}

/** Единица количества: «1 284 500 вызовов». */
export const UNIT_LABELS: Record<InvoiceUnit, string> = {
  call: 'вызовов',
  ms: 'мс',
  gb_second: 'ГБ·с',
  vcpu_second: 'vCPU·с',
  cold_call: 'холодных стартов',
  init_second: 'с инициализации',
}

/** Единица ставки: «0,0000002 ₽ / вызов». */
export const RATE_UNIT_LABELS: Record<InvoiceUnit, string> = {
  call: 'вызов',
  ms: 'мс',
  gb_second: 'ГБ·с',
  vcpu_second: 'vCPU·с',
  cold_call: 'старт',
  init_second: 'с',
}

export const COLD_START_POLICY_LABELS: Record<ColdStartPolicy, string> = {
  free: 'не тарифицируется',
  as_duration: 'как обычное время',
  separate_rate: 'отдельная ставка',
}

/** Промежуточные значения аудита. Неизвестные ключи показываем как есть. */
export const INTERMEDIATE_LABELS: Record<string, string> = {
  calls: 'Вызовов',
  billable_ms_sum: 'Оплачиваемое время, мс',
  gb_seconds: 'ГБ·с',
  vcpu_seconds: 'vCPU·с',
  cold_calls: 'Холодных стартов',
  init_billable_ms_sum: 'Оплачиваемая инициализация, мс',
}

export function unitLabel(unit: string): string {
  return UNIT_LABELS[unit as InvoiceUnit] ?? unit
}

export function rateUnitLabel(unit: string): string {
  return RATE_UNIT_LABELS[unit as InvoiceUnit] ?? unit
}

export function lineLabel(type: string): string {
  return LINE_LABELS[type as InvoiceLineType] ?? type
}
