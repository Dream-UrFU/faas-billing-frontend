import {
  Fieldset,
  NumberInput,
  Radio,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  type TextInputProps,
} from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import type { PlanRates, PlanVersion } from '../../shared/api/types'
import { changedFields, type PriceField, type RateFormValues } from './rateForm'

interface RatesFieldsProps<T extends RateFormValues> {
  form: UseFormReturnType<T>
  /** Действующая версия: рядом с изменённым полем показываем, что было. */
  base?: PlanVersion
}

const PRICE_INPUTS: { field: PriceField; label: string; unit: string; hint: string }[] = [
  {
    field: 'price_per_call',
    label: 'Плата за вызов',
    unit: '₽ / вызов',
    hint: 'Берётся за каждый вызов',
  },
  {
    field: 'price_per_ms',
    label: 'Время исполнения',
    unit: '₽ / мс',
    hint: 'За миллисекунду работы после округления. 0 — время не тарифицируется отдельно',
  },
  {
    field: 'price_per_gb_second',
    label: 'Память',
    unit: '₽ / ГБ·с',
    hint: 'Выделенная память × время исполнения',
  },
  {
    field: 'price_per_vcpu_second',
    label: 'CPU',
    unit: '₽ / vCPU·с',
    hint: 'Выделенные vCPU × время исполнения',
  },
]

const COLD_START_OPTIONS = [
  { value: 'free', label: 'Не тарифицировать', hint: 'Инициализация бесплатна для клиента' },
  {
    value: 'as_duration',
    label: 'Как обычное время',
    hint: 'Время init считается по ставкам времени, памяти и CPU',
  },
  {
    value: 'separate_rate',
    label: 'Отдельная ставка',
    hint: 'Своя цена за секунду инициализации',
  },
] as const

function wasHint(base: PlanVersion | undefined, key: keyof PlanRates, changed: Set<string>) {
  if (!base || !changed.has(key)) return null
  const value = base[key]
  return `в v${base.version}: ${value === null ? 'не задано' : String(value)}`
}

/** Общие текстовые свойства поля ставки: цифры, без автозамен, моноширинно. */
const rateInputProps: Partial<TextInputProps> = {
  inputMode: 'decimal',
  autoComplete: 'off',
  spellCheck: false,
  classNames: { input: 'numeric' },
}

/** Поля ставок W3: четыре цены, округление, политика cold start. */
export function RatesFields<T extends RateFormValues>({ form, base }: RatesFieldsProps<T>) {
  const changed = changedFields(form.values, base) as Set<string>

  return (
    <Stack gap="lg">
      <Fieldset legend="Ставки" variant="unstyled">
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          {PRICE_INPUTS.map(({ field, label, unit, hint }) => (
            <TextInput
              key={field}
              label={label}
              description={wasHint(base, field, changed) ?? hint}
              rightSection={
                <Text size="xs" c="dimmed" pr="xs">
                  {unit}
                </Text>
              }
              rightSectionWidth={84}
              placeholder="0.0000000"
              required
              {...rateInputProps}
              {...form.getInputProps(field)}
            />
          ))}
        </SimpleGrid>
      </Fieldset>

      <Fieldset legend="Округление времени" variant="unstyled">
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <NumberInput
            label="Шаг округления"
            description={
              wasHint(base, 'rounding_ms', changed) ?? 'Время округляется вверх до кратного, 1–1000'
            }
            suffix=" мс"
            min={1}
            max={1000}
            allowDecimal={false}
            allowNegative={false}
            required
            {...form.getInputProps('rounding_ms')}
          />
          <NumberInput
            label="Минимальная длительность"
            description={
              wasHint(base, 'min_duration_ms', changed) ??
              'Короче вызов не считается, 0–60000. 0 — без минимума'
            }
            suffix=" мс"
            min={0}
            max={60_000}
            allowDecimal={false}
            allowNegative={false}
            thousandSeparator=" "
            required
            {...form.getInputProps('min_duration_ms')}
          />
        </SimpleGrid>
      </Fieldset>

      <Radio.Group
        label="Cold start"
        description={
          wasHint(base, 'cold_start_policy', changed) ?? 'Кто платит за инициализацию функции'
        }
        {...form.getInputProps('cold_start_policy')}
      >
        <Stack gap="sm" mt="xs">
          {COLD_START_OPTIONS.map((o) => (
            <Radio key={o.value} value={o.value} label={o.label} description={o.hint} />
          ))}
        </Stack>
      </Radio.Group>

      {form.values.cold_start_policy === 'separate_rate' && (
        <TextInput
          label="Ставка за секунду инициализации"
          description={wasHint(base, 'cold_start_rate_per_second', changed)}
          rightSection={
            <Text size="xs" c="dimmed" pr="xs">
              ₽ / с
            </Text>
          }
          rightSectionWidth={52}
          maw={360}
          required
          {...rateInputProps}
          {...form.getInputProps('cold_start_rate_per_second')}
        />
      )}
    </Stack>
  )
}
