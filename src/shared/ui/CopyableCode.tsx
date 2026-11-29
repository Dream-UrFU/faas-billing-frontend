import { ActionIcon, Box, Code, CopyButton, Tooltip } from '@mantine/core'
import { IconCheck, IconCopy } from '@tabler/icons-react'
import classes from './CopyableCode.module.css'

interface CopyableCodeProps {
  code: string
  /** Что копируется: «ключ», «команду». Попадает в подпись кнопки. */
  what: string
  /** Однострочное значение (ключ) или блок кода. */
  block?: boolean
}

/** Код или ключ с кнопкой копирования. Подтверждение видно и объявляется скринридером. */
export function CopyableCode({ code, what, block = false }: CopyableCodeProps) {
  return (
    <Box className={classes.root}>
      <Code
        block={block}
        className={block ? classes.block : classes.inline}
        // Блок прокручивается по горизонтали: без tabIndex с клавиатуры его не прокрутить.
        {...(block ? { tabIndex: 0, 'aria-label': `Код: ${what}` } : {})}
      >
        {code}
      </Code>
      <CopyButton value={code} timeout={2000}>
        {({ copied, copy }) => (
          <Tooltip label={copied ? 'Скопировано' : `Скопировать ${what}`} withArrow>
            <ActionIcon
              className={classes.button}
              variant={copied ? 'filled' : 'default'}
              color={copied ? 'green' : undefined}
              size="lg"
              onClick={copy}
              aria-label={copied ? 'Скопировано' : `Скопировать ${what}`}
            >
              {copied ? (
                <IconCheck size={18} stroke={1.75} aria-hidden />
              ) : (
                <IconCopy size={18} stroke={1.75} aria-hidden />
              )}
            </ActionIcon>
          </Tooltip>
        )}
      </CopyButton>
    </Box>
  )
}
