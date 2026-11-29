import { expect, test } from '@playwright/test'
import { expectAccessible } from './axe'

/** Мобильная ширина: меню за бургером, страница не прокручивается вбок. */
test('мобильное меню и экраны без горизонтальной прокрутки', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Дашборд' })).toBeVisible()

  await page.getByRole('button', { name: 'Открыть меню' }).click()
  await page
    .getByRole('navigation', { name: 'Разделы' })
    .getByRole('link', { name: 'Журнал' })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Журнал' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Открыть меню' })).toBeVisible()

  for (const path of [
    '/',
    '/functions/new',
    '/plans/0c9d7e11-6a2b-4c3d-8e4f-5a6b7c8d9e0f',
    '/invoices/2026-10',
    '/journal',
  ]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, `горизонтальная прокрутка на ${path}`).toBe(0)
    await expectAccessible(page)
  }
})
