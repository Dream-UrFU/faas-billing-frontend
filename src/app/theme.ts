import { createTheme, type MantineColorsTuple } from '@mantine/core'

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
  },
})
