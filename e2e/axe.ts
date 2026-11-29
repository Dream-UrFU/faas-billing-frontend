import { createRequire } from 'node:module'
import { expect, type Page } from '@playwright/test'

const require = createRequire(import.meta.url)
const AXE_PATH = require.resolve('axe-core/axe.min.js')

interface AxeViolation {
  id: string
  impact: string | null
  help: string
  nodes: { target: string[]; failureSummary?: string; html?: string }[]
}

/**
 * Проверка доступности текущего экрана по WCAG 2.2 AA (axe-core).
 * Панель React Query Devtools исключаем: она есть только в разработке.
 */
export async function expectAccessible(page: Page) {
  await page.addScriptTag({ path: AXE_PATH })
  const violations = await page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: { run: (...a: unknown[]) => Promise<{ violations: AxeViolation[] }> }
      }
    ).axe
    const result = await axe.run(document, {
      exclude: [['.tsqd-parent-container'], ['.tsqd-open-btn-container']],
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
      },
    })
    return result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary, html: n.html })),
    }))
  })
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([])
}
