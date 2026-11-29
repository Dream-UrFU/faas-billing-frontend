import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp, setupMockServer } from '../../test/utils'

setupMockServer()

/** Intl ставит неразрывные пробелы: сводим их к обычным. */
const text = (el: Element) => el.textContent?.replace(/\s+/g, ' ').trim()

describe('счёт W5', () => {
  it('показывает строки по версии тарифа и итог, который с ними сходится', async () => {
    await renderApp('/invoices/2026-10')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Счёт за октябрь 2026' }),
    ).toBeInTheDocument()

    const table = await screen.findByRole('table')
    expect(
      within(table).getByRole('columnheader', { name: 'Тариф Standard v3' }),
    ).toBeInTheDocument()
    const rows = within(table)
      .getAllByRole('row')
      .filter((r) => within(r).queryByRole('rowheader'))
      .map(text)
    expect(rows).toEqual([
      'Вызовы1 284 500 вызовов0,0000002 ₽ / вызов0,2569 ₽Аудит',
      'Время исполнения96 120 400 мс0,000000001 ₽ / мс0,0961 ₽Аудит',
      'Память48 060,2 ГБ·с0,0000166 ₽ / ГБ·с0,7978 ₽Аудит',
      'CPU48 060,2 vCPU·с0,000018 ₽ / vCPU·с0,8651 ₽Аудит',
      'Cold start41 200 холодных стартовнет отдельной0,2413 ₽Аудит',
      'Итого2,2572 ₽',
    ])
  })

  it('закрытый месяц предупреждает, что счёт ещё может измениться', async () => {
    await renderApp('/invoices/2026-10')
    expect(await screen.findByText('Закрыт')).toBeInTheDocument()
    expect(screen.getByText(/опозданием до 30 дней/)).toBeInTheDocument()
  })

  it('раскрывает строку до аудита расчёта', async () => {
    const user = userEvent.setup()
    await renderApp('/invoices/2026-10')
    const button = await screen.findByRole('button', { name: 'Аудит строки «Память»' })
    expect(button).toHaveAttribute('aria-expanded', 'false')

    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const audit = document.getElementById(button.getAttribute('aria-controls')!)!
    expect(within(audit).getByText(/Пересчитываем строку/)).toBeInTheDocument()

    expect(
      await within(audit).findByText(/price_per_gb_second$/, {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(within(audit).getByText('Дублей отброшено').nextSibling).toHaveTextContent('3 112')
    expect(within(audit).getByText('ГБ·с').nextSibling).toHaveTextContent('48 060,2')
    expect(within(audit).getByText(/^7d2e41c0/)).toBeInTheDocument()
    expect(within(audit).getByRole('link', { name: /журнале/ })).toHaveAttribute(
      'href',
      '/journal?month=2026-10',
    )

    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById(button.getAttribute('aria-controls')!)).toBeNull()
  })

  it('пустой месяц: понятное сообщение', async () => {
    await renderApp('/invoices/2026-05')
    expect(await screen.findByText(/За май 2026 вызовов не было/)).toBeInTheDocument()
  })

  it('месяц из будущего в адресе заменяется текущим', async () => {
    await renderApp('/invoices/2999-01')
    expect(await screen.findByRole('heading', { level: 1 })).not.toHaveTextContent('2999')
  })
})
