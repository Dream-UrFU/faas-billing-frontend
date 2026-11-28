import { Alert, Anchor, Button, Grid, Group, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { endpoints } from '../../shared/api/endpoints'
import { formatDateTime } from '../../shared/lib/format'
import { PageHeader } from '../../shared/ui/PageHeader'
import { Panel } from '../../shared/ui/Panel'
import { Calculator } from './Calculator'
import {
  EMPTY_RATES,
  ratesValid,
  toRates,
  toValidFrom,
  validateRateForm,
  type RateFormValues,
} from './rateForm'
import { RatesFields } from './RatesFields'
import { StartField } from './StartField'
import { formErrorsFromApi } from './submitErrors'

type NewPlanValues = RateFormValues & { name: string }

/** Новый тариф с первой версией (POST /v1/plans). После создания — в редактор плана. */
export function NewPlanPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const form = useForm<NewPlanValues>({
    mode: 'controlled',
    initialValues: { ...EMPTY_RATES, name: '' },
    validate: (values) => {
      const errors: Record<string, string> = validateRateForm(values, { firstVersion: true })
      const name = values.name.trim()
      if (!name) errors.name = 'Введите название тарифа'
      else if (name.length > 64) errors.name = 'Не длиннее 64 символов'
      return errors
    },
  })

  const create = useMutation({
    mutationFn: (values: NewPlanValues) =>
      endpoints.createPlan({
        name: values.name.trim(),
        ...toRates(values),
        valid_from: toValidFrom(values),
      }),
    onSuccess: (plan) => {
      notifications.show({
        color: 'green',
        title: `Тариф ${plan.name} создан`,
        message: `Версия v1 действует с ${formatDateTime(plan.version.valid_from)}`,
      })
      void queryClient.invalidateQueries({ queryKey: ['plans'] })
      void navigate(`/plans/${plan.id}`)
    },
    onError: (error, values) => {
      const errors = formErrorsFromApi(error, values)
      if (errors) form.setErrors(errors)
    },
  })

  const generalError =
    create.isError && !formErrorsFromApi(create.error, form.values) ? create.error : null

  return (
    <>
      <PageHeader
        title="Новый тариф"
        description="Ставки первой версии. Менять их потом можно только новой версией"
        actions={
          <Anchor component={Link} to="/plans" size="sm">
            Все тарифы
          </Anchor>
        }
      />
      <Grid gap="lg" align="flex-start">
        <Grid.Col span={{ base: 12, lg: 7 }}>
          <Panel title="Первая версия">
            <form onSubmit={form.onSubmit((values) => create.mutate(values))} noValidate>
              <Stack gap="xl">
                <TextInput
                  label="Название тарифа"
                  description="Его увидят при подключении функции, до 64 символов"
                  placeholder="Standard"
                  maw={360}
                  required
                  data-autofocus
                  {...form.getInputProps('name')}
                />
                <RatesFields form={form} />
                <StartField form={form} firstVersion />
                {generalError && (
                  <Alert color="red" variant="light" title="Тариф не создан">
                    {generalError.message}
                  </Alert>
                )}
                <Group>
                  <Button type="submit" loading={create.isPending}>
                    Создать тариф
                  </Button>
                  <Button component={Link} to="/plans" variant="default">
                    Отмена
                  </Button>
                </Group>
              </Stack>
            </form>
          </Panel>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 5 }}>
          <Panel title="Калькулятор">
            <Calculator rates={ratesValid(form.values) ? toRates(form.values) : null} />
          </Panel>
        </Grid.Col>
      </Grid>
    </>
  )
}
