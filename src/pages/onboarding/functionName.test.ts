import { describe, expect, it } from 'vitest'
import { validateFunctionName } from './functionName'

describe('validateFunctionName', () => {
  it('принимает имена по правилу контракта', () => {
    expect(validateFunctionName('resize-image')).toBeNull()
    expect(validateFunctionName('3d-render')).toBeNull()
    expect(validateFunctionName('a')).toBeNull()
    expect(validateFunctionName('a'.repeat(63))).toBeNull()
  })

  it('объясняет, что не так', () => {
    expect(validateFunctionName('   ')).toBe('Введите название функции')
    expect(validateFunctionName('a'.repeat(64))).toBe('Не длиннее 63 символов')
    expect(validateFunctionName('Resize')).toMatch(/строчные/)
    expect(validateFunctionName('-resize')).toBe('Начните с буквы или цифры')
    expect(validateFunctionName('resize image')).toMatch(/без пробелов/)
    expect(validateFunctionName('ресайз')).toMatch(/латинские/)
    expect(validateFunctionName('resize_image')).toMatch(/дефис/)
  })
})
