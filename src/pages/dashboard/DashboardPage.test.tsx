import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { FN_RESIZE } from '../../mocks/data'
import { renderApp, setupMockServer } from '../../test/utils'
import { share } from './costParts'

const server = setupMockServer()

function region(name: string) {
  return screen.getByRole('region', { name })
}

describe('дашборд W1', () => {
  it('показывает карточки сводки', async () => {
    await renderApp('/?month=2026-10')
    expect(await screen.findByText('1 284 500')).toBeInTheDocument()
    expect(screen.getByText('+12 % к прошлому периоду')).toBeInTheDocument()
    expect(screen.getByText('2,26 ₽')).toBeInTheDocument()
    expect(screen.getByText('точно: 2,2572 ₽')).toBeInTheDocument()
    expect(screen.getByText('Потребление и начисления за октябрь 2026')).toBeInTheDocument()
  })

  it('раскладывает стоимость на пять частей с долями', async () => {
    await renderApp('/?month=2026-10')
    const structure = region('Структура стоимости')
    const items = await within(structure).findAllByRole('listitem')
    // Intl ставит неразрывные пробелы: сводим их к обычным.
    expect(items.map((li) => li.textContent?.replace(/\s+/g, ' '))).toEqual([
      'Вызовы0,2569 ₽11,4 %',
      'Время исполнения0,0961 ₽4,3 %',
      'Память0,7978 ₽35,3 %',
      'CPU0,8651 ₽38,3 %',
      'Cold start0,2413 ₽10,7 %',
    ])
  })

  it('показывает топ функций со ссылками на детализацию', async () => {
    await renderApp('/?month=2026-10')
    const top = region('Топ функций по стоимости')
    const link = await within(top).findByRole('link', { name: 'resize-image' })
    expect(link).toHaveAttribute('href', `/functions/${FN_RESIZE}`)
    expect(within(top).getAllByRole('row')).toHaveLength(4)
  })

  it('кладёт таблицу дней для скринридера рядом с графиком', async () => {
    await renderApp('/?month=2026-10')
    const table = await within(region('Потребление по дням')).findByRole('table', {
      name: 'Вызовы и стоимость по дням',
    })
    // В октябре 31 день, плюс строка заголовка.
    expect(within(table).getAllByRole('row')).toHaveLength(32)
  })

  it('с выбранной функцией прячет топ: эндпоинт не умеет фильтровать по функции', async () => {
    await renderApp(`/?month=2026-10&function=${FN_RESIZE}`)
    expect(await screen.findByText('1 284 500')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Топ функций по стоимости' })).toBeNull()
  })

  it('ошибка одного блока не ломает остальные и даёт повторить', async () => {
    server.use(
      http.get('/v1/usage/summary', () =>
        HttpResponse.json(
          { error: { code: 'unavailable', message: 'БД недоступна', field: null } },
          { status: 503 },
        ),
      ),
    )
    await renderApp('/?month=2026-10')
    expect(await screen.findByText('Не удалось загрузить сводку')).toBeInTheDocument()
    expect(screen.getByText('БД недоступна')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
    // График и топ грузятся независимо
    expect(
      await within(region('Топ функций по стоимости')).findByRole('link', { name: 'resize-image' }),
    ).toBeInTheDocument()
  })

  it('неверный месяц в адресе заменяется текущим', async () => {
    await renderApp('/?month=2099-01')
    expect(await screen.findByText(/^Потребление и начисления за/)).not.toHaveTextContent('2099')
  })
})

describe('share', () => {
  it('считает долю и не делит на ноль', async () => {
    expect(share('0.2569', '2.2572')).toBeCloseTo(11.38, 2)
    expect(share('0.0000', '0.0000')).toBe(0)
  })
})
