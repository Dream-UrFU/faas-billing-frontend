import { Badge, type BadgeProps, type MantineColor } from '@mantine/core'
import type { ReactNode } from 'react'
import classes from './StatusBadge.module.css'

interface StatusBadgeProps extends Omit<BadgeProps, 'color' | 'variant' | 'leftSection'> {
  color: MantineColor
  children: ReactNode
}

/**
 * Значок статуса. Цветной текст на светлой подложке Mantine не проходит контраст
 * 4,5:1 (зелёный 3,8:1, жёлтый 2,8:1), поэтому текст тёмный, а цвет несёт
 * подложка и точка. Смысл всегда в словах, цвет только дублирует его.
 */
export function StatusBadge({ color, children, ...props }: StatusBadgeProps) {
  return (
    <Badge
      variant="light"
      color={color}
      tt="none"
      className={classes.root}
      leftSection={
        <span
          className={classes.dot}
          style={{ backgroundColor: `var(--mantine-color-${color}-6)` }}
          aria-hidden
        />
      }
      {...props}
    >
      {children}
    </Badge>
  )
}
