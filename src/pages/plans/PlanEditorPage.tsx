import { Alert, Anchor, Button, Fieldset, Grid, Group, Skeleton, Stack, Text } from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { IconCalendarClock } from '@tabler/icons-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../../shared/api/client'
import { endpoints } from '../../shared/api/endpoints'
import { formatDateTime } from '../../shared/lib/format'
import { useRole } from '../../shared/session/roles'
import { PageHeader } from '../../shared/ui/PageHeader'
import { Panel } from '../../shared/ui/Panel'
import { QueryError } from '../../shared/ui/QueryError'
import { Calculator } from './Calculator'
import classes from './PlanEditorPage.module.css'
import { planQueries } from './queries'
import {
  changedFields,
  EMPTY_RATES,
  fromVersion,
  ratesValid,
  toRates,
  toValidFrom,
  validateRateForm,
  type RateFormValues,
} from './rateForm'
import { RatesFields } from './RatesFields'
import { StartField } from './StartField'
import { formErrorsFromApi } from './submitErrors'
import { VersionHistory } from './VersionHistory'

/**
 * W3. Редактор тарифного плана. Версии неизменяемы: форма всегда создаёт
 * новую версию (POST /v1/plans/{id}/versions), прошлые счета не пересчитываются.
 * Роли без права менять тарифы видят ставки действующей версии только для чтения.
 */
export function PlanEditorPage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const { canEditPlans } = useRole()
  const plans = useQuery(planQueries.list())
  const versions = useQuery(planQueries.versions(id))

  const plan = plans.data?.items.find((p) => p.id === id)
  const items = versions.data?.items ?? []
  const base = items.find((v) => v.status === 'active') ?? items[0]

  const form = useForm<RateFormValues>({
    mode: 'controlled',
    initialValues: EMPTY_RATES,
    validate: (values) => validateRateForm(values),
  })

  // Форма начинается со ставок действующей версии, когда версии загрузились.
  useEffect(() => {
    if (base) form.initialize(fromVersion(base))
    // initialize срабатывает один раз; form стабилен между рендерами
    // oxlint-disable-next-line react/exhaustive-deps
  }, [base?.version])

  const create = useMutation({
    mutationFn: (values: RateFormValues) =>
      endpoints.createPlanVersion(id, { ...toRates(values), valid_from: toValidFrom(values) }),
    onSuccess: (version) => {
      notifications.show({
        color: 'green',
        title: `Версия v${version.version} создана`,
        message: `Начнёт действовать ${formatDateTime(version.valid_from)}`,
      })
      form.setFieldValue('start', 'asap')
      void queryClient.invalidateQueries({ queryKey: ['plans'] })
      void queryClient.invalidateQueries({ queryKey: ['audit-log'] })
    },
    onError: (error, values) => {
      const errors = formErrorsFromApi(error, values)
      if (errors) form.setErrors(errors)
    },
  })

  if (versions.isError) {
    const notFound = versions.error instanceof ApiError && versions.error.status === 404
    return (
      <>
        <PageHeader title="Тариф" />
        {notFound ? (
          <Text>
            Такого тарифа нет.{' '}
            <Anchor component={Link} to="/plans">
              Вернуться к списку тарифов
            </Anchor>
          </Text>
        ) : (
          <QueryError
            title="Не удалось загрузить версии тарифа"
            error={versions.error}
            onRetry={() => versions.refetch()}
          />
        )}
      </>
    )
  }

  const scheduled = plan?.scheduled_version
  const changed = changedFields(form.values, base)
  const generalError =
    create.isError && !formErrorsFromApi(create.error, form.values) ? create.error : null

  return (
    <>
      <PageHeader
        title={plan ? `Тариф ${plan.name}` : 'Тариф'}
        description={
          !plan
            ? undefined
            : plan.current_version
              ? `Действует v${plan.current_version.version} с ${formatDateTime(plan.current_version.valid_from)}`
              : 'Ни одна версия ещё не действует'
        }
        actions={
          <Anchor component={Link} to="/plans" size="sm">
            Все тарифы
          </Anchor>
        }
      />

      <Stack gap="lg">
        {scheduled && (
          <Alert
            color="blue"
            variant="light"
            icon={<IconCalendarClock size={20} stroke={1.75} aria-hidden />}
            title={`Запланирована версия v${scheduled.version}`}
          >
            Начнёт действовать {formatDateTime(scheduled.valid_from)}. Следующая версия должна
            начинаться позже неё.
          </Alert>
        )}

        <Grid gap="lg" align="flex-start">
          <Grid.Col span={{ base: 12, lg: 7 }}>
            <Panel
              title={canEditPlans ? 'Новая версия' : 'Действующие ставки'}
              aside={
                canEditPlans &&
                base && (
                  <Text size="sm" c="dimmed">
                    {changed.size
                      ? `Изменено полей: ${changed.size}`
                      : `Ставки как в v${base.version}`}
                  </Text>
                )
              }
            >
              {versions.isPending ? (
                <Skeleton h={420} aria-hidden />
              ) : !canEditPlans ? (
                base ? (
                  <Fieldset
                    variant="unstyled"
                    disabled
                    className={classes.readOnly}
                    aria-label={`Ставки версии v${base.version}, только просмотр`}
                  >
                    <RatesFields form={form} base={base} />
                  </Fieldset>
                ) : (
                  <Text c="dimmed">У тарифа ещё нет версий.</Text>
                )
              ) : (
                <form onSubmit={form.onSubmit((values) => create.mutate(values))} noValidate>
                  <Stack gap="xl">
                    <RatesFields form={form} base={base} />
                    <StartField form={form} />
                    {generalError && (
                      <Alert color="red" variant="light" title="Версия не создана">
                        {generalError.message}
                      </Alert>
                    )}
                    <Group>
                      <Button type="submit" loading={create.isPending}>
                        Сохранить как новую версию
                      </Button>
                      <Button
                        variant="default"
                        onClick={() => base && form.setValues(fromVersion(base))}
                        disabled={!base}
                      >
                        Вернуть ставки v{base?.version}
                      </Button>
                    </Group>
                  </Stack>
                </form>
              )}
            </Panel>
          </Grid.Col>

          <Grid.Col span={{ base: 12, lg: 5 }}>
            <Panel title="Калькулятор">
              <Calculator rates={ratesValid(form.values) ? toRates(form.values) : null} />
            </Panel>
          </Grid.Col>
        </Grid>

        <Panel title="История версий">
          {versions.isPending ? (
            <Skeleton h={120} aria-hidden />
          ) : (
            <VersionHistory
              versions={items}
              onUse={
                canEditPlans
                  ? (v) => {
                      form.setValues(fromVersion(v))
                      notifications.show({ message: `В форму подставлены ставки v${v.version}` })
                    }
                  : undefined
              }
            />
          )}
        </Panel>
      </Stack>
    </>
  )
}
