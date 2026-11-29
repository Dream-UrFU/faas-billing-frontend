import { describe, expect, it } from 'vitest'
import { unitLabel } from './labels'

describe('unitLabel', () => {
  it('согласует единицу с количеством', () => {
    expect(unitLabel('call', '1')).toBe('вызов')
    expect(unitLabel('call', '851')).toBe('вызов')
    expect(unitLabel('call', '852')).toBe('вызова')
    expect(unitLabel('call', '11')).toBe('вызовов')
    expect(unitLabel('call', '1284500')).toBe('вызовов')
    expect(unitLabel('cold_call', '89')).toBe('холодных стартов')
    expect(unitLabel('cold_call', '21')).toBe('холодный старт')
  })

  it('сокращения и неизвестные единицы не меняет', () => {
    expect(unitLabel('ms', '1336120')).toBe('мс')
    expect(unitLabel('gb_second', '1030.4')).toBe('ГБ·с')
    expect(unitLabel('parsec', '3')).toBe('parsec')
  })
})
