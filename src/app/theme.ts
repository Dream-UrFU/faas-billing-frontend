import { createTheme, type CSSVariablesResolver, type MantineColorsTuple } from '@mantine/core'

/**
 * Временная тема. В Figma пока нет цветовых токенов: вайрфреймы серые,
 * активный пункт меню и главные кнопки тёмные. Поэтому основной цвет —
 * нейтральная шкала `ink`. Когда дизайнер утвердит акцент, меняем его
 * здесь, компоненты трогать не придётся.
 *
 * Шкала нейтральная, оттенок держим один (холодный серый), шаг 6 —
 * заливка основной кнопки, контраст белого текста на нём выше 7:1.
 */
const ink: MantineColorsTuple = [
  '#f6f7f9',
  '#eceef1',
  '#d9dde3',
  '#c1c7cf',
  '#9aa2ad',
  '#6b7480',
  '#3a414b',
  '#2c323a',
  '#1f242a',
  '#14181c',
]

export const theme = createTheme({
  primaryColor: 'ink',
  colors: { ink },
  defaultRadius: 'md',
  cursorType: 'pointer',
  fontFamily: "'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  fontFamilyMonospace:
    "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, Consolas, monospace",
  headings: {
    fontFamily: "'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    fontWeight: '600',
    sizes: {
      h1: { fontSize: '1.75rem', lineHeight: '1.2' },
      h2: { fontSize: '1.375rem', lineHeight: '1.25' },
      h3: { fontSize: '1.125rem', lineHeight: '1.3' },
    },
  },
  components: {
    Table: {
      defaultProps: { verticalSpacing: 'sm', highlightOnHover: true },
    },
    // Ссылка отличается от текста не только цветом: подчёркивание всегда (WCAG 1.4.1).
    Anchor: {
      defaultProps: { underline: 'always' },
    },
    // Цветной заголовок на светлой подложке не проходит 4,5:1 (жёлтый 2,7:1).
    // Заголовок тёмный, цвет несут иконка и подложка.
    Alert: {
      styles: { title: { color: 'var(--mantine-color-ink-9)' } },
    },
    // У кнопки закрытия уведомления нет подписи, а описание по умолчанию бледное (3,3:1).
    Notification: {
      defaultProps: { closeButtonProps: { 'aria-label': 'Закрыть уведомление' } },
      styles: { description: { color: 'var(--mantine-color-dimmed)' } },
    },
  },
})

/**
 * Приглушённый текст по умолчанию в Mantine (#868e96) даёт 3,3:1 на белом —
 * меньше 4,5:1 для обычного текста по WCAG 2.2. Наш серый проходит и на белом
 * (5,7:1), и на светлых подложках ink-0 и ink-1 (5,3:1 и 4,9:1).
 */
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    '--mantine-color-dimmed': '#5f6873',
    '--mantine-color-placeholder': '#6b7480',
  },
  dark: {},
})
