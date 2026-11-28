import { describe, expect, it } from 'vitest'
import {
  formatAgo,
  formatDate,
  formatDateTime,
  formatDay,
  formatEventCost,
  formatInteger,
  formatMoney,
  formatMonth,
  formatMs,
  formatPercent,
  formatPreciseMoney,
  formatQuantity,
  formatTimestamp,
} from './format'

/** Intl ставит неразрывные пробелы; для читаемости тестов заменяем их обычными. */
const plain = (s: string) => s.replace(/[  ]/g, ' ')

describe('formatMoney', () => {
  it('форматирует итог в рублях с копейками', () => {
    expect(plain(formatMoney('142.37'))).toBe('142,37 ₽')
    expect(plain(formatMoney('1284500'))).toBe('1 284 500,00 ₽')
  })

  it('округляет половину вверх, как итог счёта', () => {
    expect(plain(formatMoney('2.145'))).toBe('2,15 ₽')
    expect(plain(formatMoney('2.1449999999'))).toBe('2,14 ₽')
  })

  it('не теряет точность на длинных строках, где float бы ошибся', () => {
    // 0.1 + 0.2 во float даёт 0.30000000000000004; строка остаётся точной
    expect(plain(formatMoney('0.30000000000000000001'))).toBe('0,30 ₽')
    expect(plain(formatMoney('99999999999999999.995'))).toBe('100 000 000 000 000 000,00 ₽')
  })

  it('отклоняет строку, которая не является числом', () => {
    expect(() => formatMoney('12,5')).toThrow(RangeError)
    expect(() => formatMoney('')).toThrow(RangeError)
  })
})

describe('formatPreciseMoney', () => {
  it('показывает значащие цифры ставки', () => {
    expect(plain(formatPreciseMoney('0.0000002'))).toBe('0,0000002 ₽')
    expect(plain(formatPreciseMoney('0.00001361'))).toBe('0,00001361 ₽')
  })

  it('не дописывает лишние нули', () => {
    expect(plain(formatPreciseMoney('0.5'))).toBe('0,50 ₽')
  })
})

describe('числа', () => {
  it('разделяет разряды пробелом', () => {
    expect(plain(formatInteger(1284500))).toBe('1 284 500')
  })

  it('форматирует дробные количества', () => {
    expect(plain(formatQuantity('48060.200'))).toBe('48 060,2')
  })

  it('добавляет плюс к росту, если просят', () => {
    expect(plain(formatPercent(12, { signed: true }))).toBe('+12 %')
    expect(plain(formatPercent(-3.25, { signed: true }))).toBe('-3,3 %')
    expect(plain(formatPercent(2.1))).toBe('2,1 %')
  })

  it('форматирует миллисекунды', () => {
    expect(plain(formatMs(74.8))).toBe('75 мс')
  })
})

describe('даты', () => {
  it('форматирует день бакета по UTC', () => {
    // 23:30 UTC — в Екатеринбурге уже следующий день, но бакет UTC
    expect(plain(formatDay('2026-10-01T23:30:00.000Z'))).toBe('1 окт.')
  })

  it('называет месяц в именительном падеже', () => {
    expect(formatMonth('2026-10')).toBe('октябрь 2026')
  })

  it('показывает, сколько прошло', () => {
    const now = Date.parse('2026-10-28T13:30:10.000Z')
    expect(formatAgo('2026-10-28T13:30:10.000Z', now)).toBe('сейчас')
    expect(formatAgo('2026-10-28T13:30:05.000Z', now)).toBe('5 секунд назад')
    expect(formatAgo('2026-10-28T13:28:10.000Z', now)).toBe('2 минуты назад')
    expect(formatAgo('2026-10-28T10:30:10.000Z', now)).toBe('3 часа назад')
    expect(formatAgo('2026-10-26T13:30:10.000Z', now)).toBe('позавчера')
  })
})

describe('дата и время по UTC', () => {
  it('подписывает UTC', () => {
    expect(plain(formatDateTime('2026-12-01T00:00:00.000Z'))).toBe('1 дек. 2026 г., 00:00 UTC')
    expect(plain(formatDate('2026-10-01T00:00:00.000Z'))).toBe('1 окт. 2026 г.')
  })
})

describe('formatTimestamp', () => {
  it('показывает момент события по UTC с секундами', () => {
    expect(plain(formatTimestamp('2026-10-28T13:30:02.310Z'))).toBe('28 окт., 13:30:02')
  })
})

describe('formatEventCost', () => {
  it('держит 10 знаков, чтобы столбец стоимостей был ровным', () => {
    expect(plain(formatEventCost('0.000002579'))).toBe('0,0000025790 ₽')
    expect(plain(formatEventCost('0.0000143825'))).toBe('0,0000143825 ₽')
  })
})
