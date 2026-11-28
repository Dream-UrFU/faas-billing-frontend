import { describe, expect, it } from 'vitest'
import { ApiError } from './client'

describe('ApiError.fieldErrors', () => {
  it('собирает все поля из details, первая ошибка поля побеждает', () => {
    const error = new ApiError(422, {
      code: 'validation_error',
      message: 'rates.price_per_call должен быть не меньше 0',
      field: 'rates.price_per_call',
      details: [
        { field: 'rates.price_per_call', message: 'не меньше 0' },
        { field: 'rates.rounding_ms', message: 'от 1 до 1000' },
        { field: 'rates.price_per_call', message: 'вторая ошибка того же поля' },
        { field: null, message: 'ошибка без поля' },
      ],
    })
    expect(error.fieldErrors()).toEqual({
      'rates.price_per_call': 'не меньше 0',
      'rates.rounding_ms': 'от 1 до 1000',
    })
  })

  it('без details берёт поле первой ошибки', () => {
    const error = new ApiError(409, {
      code: 'conflict',
      message: 'Функция с таким именем уже есть',
      field: 'name',
    })
    expect(error.fieldErrors()).toEqual({ name: 'Функция с таким именем уже есть' })
  })

  it('ошибка не про поле не даёт ошибок полей', () => {
    const error = new ApiError(503, { code: 'unavailable', message: 'БД недоступна', field: null })
    expect(error.fieldErrors()).toEqual({})
    expect(error.retryable).toBe(true)
  })
})
