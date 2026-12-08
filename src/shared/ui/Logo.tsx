interface LogoProps {
  size?: number
}

/**
 * Знак продукта: кольцо — общий счёт, оранжевый сектор — доля в нём.
 * Тот же рисунок лежит в public/favicon.svg. Знак декоративный:
 * название продукта всегда стоит рядом текстом.
 */
export function Logo({ size = 28 }: LogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden focusable="false">
      <rect width="32" height="32" rx="8" fill="#1f242a" />
      <circle cx="16" cy="16" r="8.5" stroke="#4c6ef5" strokeWidth="3" />
      <path
        d="M16 7.5a8.5 8.5 0 0 1 8.5 8.5"
        stroke="#ff922b"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="2.2" fill="#fff" />
    </svg>
  )
}
