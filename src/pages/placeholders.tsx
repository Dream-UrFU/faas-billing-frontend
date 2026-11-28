import { Button, Stack, Text } from '@mantine/core'
import { Link, useParams } from 'react-router'
import { PageHeader } from '../shared/ui/PageHeader'
import { WipNotice } from '../shared/ui/WipNotice'

/*
 * Заглушки экранов, которые ещё не свёрстаны. Каждый экран по мере готовности
 * переезжает в свою папку в pages/, как dashboard.
 */

export function FunctionsPage() {
  return (
    <>
      <PageHeader
        title="Функции"
        actions={
          <Button component={Link} to="/functions/new">
            Подключить функцию
          </Button>
        }
      />
      <WipNotice
        wireframe="W1, W4"
        items={['список функций с тарифом и режимом', 'переход к детализации функции']}
      />
    </>
  )
}

export function OnboardingPage() {
  return (
    <>
      <PageHeader
        title="Подключение функции"
        description="Три шага: функция, ключ, тестовое событие"
      />
      <WipNotice
        wireframe="W4"
        items={[
          'название функции и выбор тарифа',
          'API-ключ: показывается один раз, с кнопкой копирования',
          'пример curl и ожидание первого события',
        ]}
      />
    </>
  )
}

export function FunctionDetailPage() {
  const { id } = useParams()
  return (
    <>
      <PageHeader title={`Функция ${id ?? ''}`.trim()} />
      <WipNotice
        wireframe="W2"
        items={[
          'вызовы по часам',
          'длительность p50, p95, p99',
          'доля и стоимость cold start',
          'последние события с пагинацией',
        ]}
      />
    </>
  )
}

export function PlansPage() {
  return (
    <>
      <PageHeader title="Тарифы" />
      <WipNotice
        wireframe="W3"
        items={[
          'ставки: за вызов, за мс, за ГБ·с, за vCPU·с',
          'округление и минимальная длительность',
          'политика cold start',
          'калькулятор и история версий',
          'сохранение только новой версией, задним числом нельзя',
        ]}
      />
    </>
  )
}

export function InvoicesPage() {
  return (
    <>
      <PageHeader title="Счета" />
      <WipNotice
        wireframe="W5"
        items={[
          'строки счёта по версиям тарифа и итог',
          'раскрытие строки до аудита расчёта: формула, версия тарифа, хэш',
        ]}
      />
    </>
  )
}

export function JournalPage() {
  return (
    <>
      <PageHeader title="Журнал" />
      <WipNotice
        wireframe="W6"
        items={[
          'события со статусом: принято, дубль, отклонено',
          'изменения тарифов',
          'фильтры по функции, статусу и времени',
        ]}
      />
    </>
  )
}

export function NotFoundPage() {
  return (
    <Stack align="flex-start">
      <PageHeader title="Страница не найдена" />
      <Text>Такого адреса нет. Проверьте ссылку или вернитесь на дашборд.</Text>
      <Button component={Link} to="/">
        Перейти на дашборд
      </Button>
    </Stack>
  )
}
