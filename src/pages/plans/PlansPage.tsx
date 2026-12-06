import { Anchor, Button, Paper, Skeleton, Table, Text } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { formatDateTime } from '../../shared/lib/format'
import { useRole } from '../../shared/session/roles'
import { StatusBadge } from '../../shared/ui/StatusBadge'
import { PageHeader } from '../../shared/ui/PageHeader'
import { QueryError } from '../../shared/ui/QueryError'
import { planQueries } from './queries'

/** Список тарифных планов. Редактор версии — по клику на план (W3). */
export function PlansPage() {
  const plans = useQuery(planQueries.list())
  const { canEditPlans } = useRole()

  return (
    <>
      <PageHeader
        title="Тарифы"
        description="Цена меняется только новой версией: прошлые вызовы считаются по старой"
        actions={
          canEditPlans && (
            <Button
              component={Link}
              to="/plans/new"
              leftSection={<IconPlus size={16} stroke={1.75} aria-hidden />}
            >
              Создать тариф
            </Button>
          )
        }
      />

      {plans.isError ? (
        <QueryError
          title="Не удалось загрузить тарифы"
          error={plans.error}
          onRetry={() => plans.refetch()}
        />
      ) : !plans.data ? (
        <Skeleton h={160} radius="md" aria-hidden />
      ) : plans.data.items.length === 0 ? (
        <Paper withBorder p="xl">
          <Text mb={canEditPlans ? 'md' : 0}>
            Тарифов пока нет. Без тарифа функцию не подключить.
          </Text>
          {canEditPlans && (
            <Button component={Link} to="/plans/new">
              Создать первый тариф
            </Button>
          )}
        </Paper>
      ) : (
        <Paper withBorder>
          <Table.ScrollContainer minWidth={560}>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Тариф</Table.Th>
                  <Table.Th>Действующая версия</Table.Th>
                  <Table.Th>Запланировано</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {plans.data.items.map((plan) => (
                  <Table.Tr key={plan.id}>
                    <Table.Td>
                      <Anchor component={Link} to={`/plans/${plan.id}`} fw={600}>
                        {plan.name}
                      </Anchor>
                    </Table.Td>
                    <Table.Td>
                      {plan.current_version ? (
                        <>
                          v{plan.current_version.version}, с{' '}
                          {formatDateTime(plan.current_version.valid_from)}
                        </>
                      ) : (
                        <Text span c="dimmed" size="sm">
                          ещё не действует
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      {plan.scheduled_version ? (
                        <StatusBadge color="blue">
                          v{plan.scheduled_version.version} с{' '}
                          {formatDateTime(plan.scheduled_version.valid_from)}
                        </StatusBadge>
                      ) : (
                        <Text span c="dimmed" size="sm">
                          нет
                        </Text>
                      )}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      )}
    </>
  )
}
