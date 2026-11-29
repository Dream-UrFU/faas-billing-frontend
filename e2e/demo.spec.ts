import { expect, test } from '@playwright/test'
import { expectAccessible } from './axe'

/*
 * Сценарий демо на защите, по шагам: подключили функцию → пришло событие →
 * видим деньги на дашборде → меняем тариф новой версией → раскрываем строку
 * счёта до аудита → находим дубль в журнале. На каждом экране — проверка axe.
 * Моки живут в памяти страницы, поэтому шаги идут по ссылкам, без перезагрузки.
 */

test('демо-сценарий от подключения функции до дубля в журнале', async ({ page }) => {
  test.setTimeout(90_000)
  const nav = page.getByRole('navigation', { name: 'Разделы' })

  // 1. Дашборд
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Дашборд' })).toBeVisible()
  await expect(page.getByText('1 284 500')).toBeVisible()
  await expectAccessible(page)

  // 2. Подключение функции: имя, ключ один раз, тестовое событие
  await page.getByRole('link', { name: 'Подключить функцию' }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Подключение функции' })).toBeFocused()
  await expect(page.getByRole('combobox', { name: /Тариф/ })).toHaveValue('Standard v3')
  await expectAccessible(page)
  await page.getByRole('textbox', { name: /Название функции/ }).fill('demo-fn')
  await page.getByRole('button', { name: 'Создать функцию и получить ключ' }).click()

  await expect(page.getByRole('heading', { level: 2, name: 'API-ключ' })).toBeFocused()
  await expect(page.getByText(/^fb_live_[0-9a-f]{32}$/)).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('checkbox', { name: 'Я сохранил ключ' }).check()
  await page.getByRole('button', { name: 'Дальше: отправить тестовое событие' }).click()

  await expect(page.getByText(/curl -X POST http:\/\/localhost:\d+\/v1\/events/)).toBeVisible()
  // Моки присылают первое событие через 6 секунд после создания функции
  await expect(page.getByRole('status')).toContainText('Событие получено и посчитано', {
    timeout: 15_000,
  })
  await expectAccessible(page)

  // 3. Тариф: новая версия, задним числом нельзя
  await nav.getByRole('link', { name: 'Тарифы' }).click()
  await page.getByRole('link', { name: 'Standard' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Тариф Standard' })).toBeVisible()
  const calculator = page.getByRole('region', { name: 'Калькулятор' })
  await expect(calculator.getByText('1,165 ₽')).toBeVisible()
  await page.getByRole('textbox', { name: 'Шаг округления' }).fill('100')
  await expect(page.getByText('Изменено полей: 1')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Сохранить как новую версию' }).click()
  await expect(page.getByText('Версия v4 создана')).toBeVisible()
  await expect(page.getByText('Запланирована версия v4')).toBeVisible()

  // 4. Счёт: строка раскрывается до аудита расчёта
  await nav.getByRole('link', { name: 'Счета' }).click()
  await page.getByRole('combobox', { name: 'Месяц' }).click()
  await page.getByRole('option', { name: 'октябрь 2026' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Счёт за октябрь 2026' })).toBeVisible()
  await expect(page.getByRole('row', { name: /Итого/ })).toContainText('2,2572 ₽')
  const audit = page.getByRole('button', { name: 'Аудит строки «Память»' })
  await audit.click()
  await expect(audit).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText(/^7d2e41c0/)).toBeVisible()
  await expectAccessible(page)

  // 5. Журнал: повтор вызова виден рядом с принятым событием и в счёт не попал
  await page.getByRole('link', { name: 'События за этот месяц в журнале' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Журнал' })).toBeVisible()
  await page.getByRole('radiogroup', { name: 'Статус события' }).getByText('Дубли').click()
  await page
    .getByRole('button', { name: /показать все события с этим id/ })
    .first()
    .click()
  const rows = page.getByRole('table').getByRole('row')
  await expect(rows).toHaveCount(3)
  await expect(rows.nth(1)).toContainText('дубль')
  await expect(rows.nth(2)).toContainText('принято')
  await expectAccessible(page)
})

test('каждый экран открывается по прямой ссылке и проходит axe', async ({ page }) => {
  for (const [path, heading] of [
    ['/functions', 'Функции'],
    ['/functions/5b0e1a52-3c1d-4f5e-9a70-1d2c3b4a5f60', 'resize-image'],
    ['/plans', 'Тарифы'],
    ['/plans/new', 'Новый тариф'],
    ['/invoices', /^Счёт за/],
    ['/journal?tab=audit', 'Журнал'],
    ['/nope', 'Страница не найдена'],
  ] as const) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    await expectAccessible(page)
  }
})
