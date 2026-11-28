import { Alert, Button, Group, Select, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { ApiError } from '../../shared/api/client'
import { endpoints } from '../../shared/api/endpoints'
import type { CreatedFunction, Plan } from '../../shared/api/types'
import { FUNCTION_NAME_MAX, validateFunctionName } from './functionName'

interface FunctionStepProps {
  onCreated: (fn: CreatedFunction) => void
}

function planLabel(plan: Plan) {
  return plan.current_version
    ? `${plan.name} v${plan.current_version.version}`
    : `${plan.name}: ещё не действует`
}

/** Шаг 1. Название и тариф. Отправка создаёт функцию и выдаёт ключ (эндпоинт 5). */
export function FunctionStep({ onCreated }: FunctionStepProps) {
  const queryClient = useQueryClient()
  const plans = useQuery({
    queryKey: ['plans'],
    queryFn: ({ signal }) => endpoints.plans(signal),
  })

  const form = useForm({
    mode: 'controlled',
    initialValues: { name: '', plan_id: '' },
    validate: {
      name: validateFunctionName,
      plan_id: (value) => (value ? null : 'Выберите тариф'),
    },
    validateInputOnBlur: true,
  })

  // Подставляем первый действующий тариф, как только список загрузился.
  const firstActive = plans.data?.items.find((p) => p.current_version)?.id
  useEffect(() => {
    if (firstActive && !form.values.plan_id) form.setFieldValue('plan_id', firstActive)
    // form стабилен между рендерами, следим только за загрузкой списка
    // oxlint-disable-next-line react/exhaustive-deps
  }, [firstActive])

  const create = useMutation({
    mutationFn: (values: typeof form.values) =>
      endpoints.createFunction({ name: values.name.trim(), plan_id: values.plan_id }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['functions'] })
      onCreated(created)
    },
    onError: (error) => {
      if (error instanceof ApiError) form.setErrors(error.fieldErrors())
    },
  })

  const fieldErrors = create.error instanceof ApiError ? create.error.fieldErrors() : {}
  const generalError = create.isError && Object.keys(fieldErrors).length === 0

  return (
    <form onSubmit={form.onSubmit((values) => create.mutate(values))} noValidate>
      <Stack gap="md" maw={520}>
        <TextInput
          label="Название функции"
          description={`Как в платформе: строчные латинские буквы, цифры и дефис, до ${FUNCTION_NAME_MAX} символов`}
          placeholder="resize-image"
          autoComplete="off"
          spellCheck={false}
          required
          data-autofocus
          {...form.getInputProps('name')}
        />
        <Select
          label="Тариф"
          description="По нему будут считаться вызовы функции"
          placeholder={plans.isPending ? 'Загружаем тарифы…' : 'Выберите тариф'}
          data={plans.data?.items.map((p) => ({ value: p.id, label: planLabel(p) })) ?? []}
          disabled={plans.isPending}
          required
          allowDeselect={false}
          {...form.getInputProps('plan_id')}
          error={form.errors.plan_id ?? (plans.isError ? 'Не удалось загрузить тарифы' : undefined)}
        />

        {generalError && (
          <Alert color="red" variant="light" title="Функция не создана">
            {create.error.message}
          </Alert>
        )}

        <Group>
          <Button type="submit" loading={create.isPending}>
            Создать функцию и получить ключ
          </Button>
        </Group>
      </Stack>
    </form>
  )
}
