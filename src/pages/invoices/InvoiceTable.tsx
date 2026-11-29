import { Button, Table, Text, VisuallyHidden } from '@mantine/core'
import { IconChevronDown } from '@tabler/icons-react'
import { Fragment, useState } from 'react'
import type { Invoice, InvoiceLine } from '../../shared/api/types'
import { formatPreciseMoney, formatQuantity } from '../../shared/lib/format'
import { lineLabel, rateUnitLabel, unitLabel } from './labels'
import { LineAudit } from './LineAudit'
import classes from './InvoiceTable.module.css'

const COLUMNS = 5

/** Строки идут блоками по версии тарифа: «Standard v3», затем пять строк. */
function groupByVersion(lines: InvoiceLine[]) {
  const groups: { key: string; title: string; lines: InvoiceLine[] }[] = []
  for (const line of lines) {
    const key = `${line.plan.id}:${line.plan_version}`
    let group = groups.at(-1)
    if (group?.key !== key) {
      group = { key, title: `${line.plan.name} v${line.plan_version}`, lines: [] }
      groups.push(group)
    }
    group.lines.push(line)
  }
  return groups
}

interface InvoiceTableProps {
  invoice: Invoice
}

/** Строки счёта W5. Каждую можно раскрыть до аудита расчёта. */
export function InvoiceTable({ invoice }: InvoiceTableProps) {
  const [open, setOpen] = useState<Set<string>>(() => new Set())
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const groups = groupByVersion(invoice.lines)

  return (
    <Table.ScrollContainer minWidth={720}>
      <Table highlightOnHover={false}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Позиция</Table.Th>
            <Table.Th ta="right">Количество</Table.Th>
            <Table.Th ta="right">Ставка</Table.Th>
            <Table.Th ta="right">Сумма</Table.Th>
            <Table.Th>
              <VisuallyHidden>Аудит расчёта</VisuallyHidden>
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        {groups.map((group) => (
          <Table.Tbody key={group.key}>
            <Table.Tr className={classes.group}>
              <Table.Th colSpan={COLUMNS} scope="colgroup">
                Тариф {group.title}
              </Table.Th>
            </Table.Tr>
            {group.lines.map((line) => {
              const expanded = open.has(line.id)
              const auditId = `audit-${line.id}`
              return (
                <Fragment key={line.id}>
                  <Table.Tr>
                    <Table.Th scope="row" fw={500}>
                      {lineLabel(line.type)}
                    </Table.Th>
                    <Table.Td ta="right">
                      {formatQuantity(line.quantity)} {unitLabel(line.unit, line.quantity)}
                    </Table.Td>
                    <Table.Td ta="right">
                      {line.rate ? (
                        `${formatPreciseMoney(line.rate)} / ${rateUnitLabel(line.unit)}`
                      ) : (
                        <Text span c="dimmed" size="sm" title="Отдельной ставки нет">
                          нет отдельной
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td ta="right" fw={500}>
                      {formatPreciseMoney(line.amount)}
                    </Table.Td>
                    <Table.Td ta="right" w={1}>
                      <Button
                        size="compact-sm"
                        variant="subtle"
                        aria-label={`Аудит строки «${lineLabel(line.type)}»`}
                        aria-expanded={expanded}
                        aria-controls={auditId}
                        onClick={() => toggle(line.id)}
                        rightSection={
                          <IconChevronDown
                            size={14}
                            stroke={1.75}
                            aria-hidden
                            className={classes.chevron}
                            data-expanded={expanded || undefined}
                          />
                        }
                      >
                        Аудит
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                  {expanded && (
                    <Table.Tr id={auditId} className={classes.audit}>
                      <Table.Td colSpan={COLUMNS}>
                        <LineAudit period={invoice.period} lineId={line.id} />
                      </Table.Td>
                    </Table.Tr>
                  )}
                </Fragment>
              )
            })}
          </Table.Tbody>
        ))}
        <Table.Tfoot>
          <Table.Tr className={classes.total}>
            <Table.Th scope="row" colSpan={3}>
              Итого
            </Table.Th>
            <Table.Td ta="right" fw={700}>
              {formatPreciseMoney(invoice.total)}
            </Table.Td>
            <Table.Td />
          </Table.Tr>
        </Table.Tfoot>
      </Table>
    </Table.ScrollContainer>
  )
}
