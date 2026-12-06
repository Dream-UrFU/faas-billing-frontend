import { describe, expect, it } from 'vitest'
import { mocksEnabled } from './mocksEnabled'

describe('mocksEnabled', () => {
  it('в dev-сервере моки включены по умолчанию', () => {
    expect(mocksEnabled(undefined, true)).toBe(true)
    expect(mocksEnabled('', true)).toBe(true)
  })

  it('в сборке для деплоя моки выключены по умолчанию', () => {
    expect(mocksEnabled(undefined, false)).toBe(false)
  })

  it('явный флаг побеждает', () => {
    expect(mocksEnabled('false', true)).toBe(false)
    expect(mocksEnabled('true', false)).toBe(true)
  })
})
