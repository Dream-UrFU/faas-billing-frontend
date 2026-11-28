import { describe, expect, it } from 'vitest'
import { monthKey, monthPeriod } from './period'

describe('monthPeriod', () => {
  it('берёт месяц по UTC, а не по локальному времени', () => {
    // 31 октября 23:30 UTC — в Екатеринбурге уже 1 ноября, но период октябрьский
    expect(monthPeriod(new Date('2026-10-31T23:30:00.000Z'))).toEqual({
      from: '2026-10-01T00:00:00.000Z',
      to: '2026-11-01T00:00:00.000Z',
    })
  })

  it('переходит через год', () => {
    expect(monthPeriod(new Date('2026-12-15T00:00:00.000Z')).to).toBe('2027-01-01T00:00:00.000Z')
  })
})

describe('monthKey', () => {
  it('дополняет месяц нулём', () => {
    expect(monthKey(new Date('2026-03-01T00:00:00.000Z'))).toBe('2026-03')
  })
})
