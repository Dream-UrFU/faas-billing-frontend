import { Tabs } from '@mantine/core'
import { PageHeader } from '../../shared/ui/PageHeader'
import { AuditTab } from './AuditTab'
import { EventsTab } from './EventsTab'
import { useJournalFilters, type JournalTab } from './useJournalFilters'

/**
 * W6. Журнал: каждое пришедшее событие со статусом (принято, дубль, отклонено)
 * и история изменений тарифов. Здесь видно, что повтор не попадает в счёт.
 */
export function JournalPage() {
  const [filters, setFilters] = useJournalFilters()

  return (
    <>
      <PageHeader
        title="Журнал"
        description="Каждое пришедшее событие и что с ним стало. Дубли и отказы в счёт не попадают"
      />
      <Tabs
        value={filters.tab}
        onChange={(value) => setFilters({ tab: (value as JournalTab | null) ?? 'events' })}
        keepMounted={false}
      >
        <Tabs.List mb="md">
          <Tabs.Tab value="events">События</Tabs.Tab>
          <Tabs.Tab value="audit">Изменения тарифов</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="events">
          <EventsTab filters={filters} onChange={setFilters} />
        </Tabs.Panel>
        <Tabs.Panel value="audit">
          <AuditTab />
        </Tabs.Panel>
      </Tabs>
    </>
  )
}
