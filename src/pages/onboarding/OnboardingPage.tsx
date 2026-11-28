import { Button, Group, Modal, Stepper, Text, Title } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router'
import type { CreatedFunction } from '../../shared/api/types'
import { PageHeader } from '../../shared/ui/PageHeader'
import { FunctionStep } from './FunctionStep'
import { KeyStep } from './KeyStep'
import { TestEventStep } from './TestEventStep'

const STEPS = ['Функция', 'API-ключ', 'Тестовое событие'] as const

/**
 * W4. Подключение функции в три шага. Ключ приходит только в ответе на создание
 * и живёт в памяти страницы, поэтому уход со страницы до отметки «сохранил»
 * переспрашиваем: и внутри приложения, и при закрытии вкладки.
 */
export function OnboardingPage() {
  const [step, setStep] = useState(0)
  const [fn, setFn] = useState<CreatedFunction | null>(null)
  const [keySaved, setKeySaved] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const keyAtRisk = fn !== null && !keySaved
  const blocker = useBlocker(keyAtRisk)

  useEffect(() => {
    if (!keyAtRisk) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [keyAtRisk])

  /** Переход на шаг. Фокус — на заголовок шага, чтобы скринридер прочитал новый шаг. */
  function goTo(next: number) {
    setStep(next)
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  function restart() {
    setFn(null)
    setKeySaved(false)
    goTo(0)
  }

  return (
    <>
      <PageHeader
        title="Подключение функции"
        description="Создайте функцию, сохраните ключ и отправьте тестовое событие"
      />

      <Stepper active={step} size="sm" mb="xl" color="ink" aria-label="Шаги подключения">
        {STEPS.map((label, i) => (
          <Stepper.Step
            key={label}
            label={label}
            description={`Шаг ${i + 1} из ${STEPS.length}`}
            aria-current={i === step ? 'step' : undefined}
          />
        ))}
      </Stepper>

      <Title order={2} size="h3" mb="md" ref={headingRef} tabIndex={-1} style={{ outline: 'none' }}>
        {STEPS[step]}
      </Title>

      {step === 0 && (
        <FunctionStep
          onCreated={(created) => {
            setFn(created)
            goTo(1)
          }}
        />
      )}
      {step === 1 && fn && (
        <KeyStep fn={fn} saved={keySaved} onSavedChange={setKeySaved} onNext={() => goTo(2)} />
      )}
      {step === 2 && fn && <TestEventStep fn={fn} onAnother={restart} />}

      <Modal
        opened={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title="Ключ не сохранён"
        centered
      >
        <Text size="sm" mb="lg">
          Если уйти сейчас, ключ функции {fn?.name} больше не показать. Его придётся выпускать
          заново, подключив функцию ещё раз.
        </Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => blocker.proceed?.()}>
            Уйти без ключа
          </Button>
          <Button onClick={() => blocker.reset?.()} data-autofocus>
            Остаться
          </Button>
        </Group>
      </Modal>
    </>
  )
}
