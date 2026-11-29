import { Radio, Stack, Text, TextInput } from '@mantine/core'
import { useState } from 'react'
import type { UseFormReturnType } from '@mantine/form'
import { formatDateTime } from '../../shared/lib/format'
import { nextMonthStart, type RateFormValues } from './rateForm'

interface StartFieldProps<T extends RateFormValues> {
  form: UseFormReturnType<T>
  /** Для первой версии нового тарифа «как можно скорее» значит «сразу». */
  firstVersion?: boolean
}

/**
 * Когда начинает действовать версия. Задним числом нельзя: тариф уже посчитанных
 * вызовов не меняется. Новая версия — не раньше чем через минуту.
 */
export function StartField<T extends RateFormValues>({
  form,
  firstVersion = false,
}: StartFieldProps<T>) {
  // Граница месяца считается от момента открытия формы, не на каждом рендере.
  const [nextMonth] = useState(() => nextMonthStart(new Date()))
  const custom = form.values.custom_from
  const customUtc = custom && !Number.isNaN(Date.parse(custom)) ? new Date(custom) : null

  return (
    <Stack gap="xs">
      <Radio.Group
        label="Начало действия"
        description={
          firstVersion
            ? 'Первая версия может начать действовать сразу'
            : 'Задним числом нельзя: вызовы, которые уже посчитаны, не пересчитываются'
        }
        {...form.getInputProps('start')}
      >
        <Stack gap="sm" mt="xs">
          <Radio value="asap" label={firstVersion ? 'Сразу' : 'Через минуту'} />
          <Radio
            value="next_month"
            label={`С начала следующего месяца: ${formatDateTime(nextMonth)}`}
          />
          <Radio value="custom" label="Своя дата и время" />
        </Stack>
      </Radio.Group>

      {form.values.start === 'custom' && (
        <TextInput
          type="datetime-local"
          label="Дата и время начала"
          description={
            customUtc
              ? `По UTC: ${formatDateTime(customUtc.toISOString())}`
              : 'Время вашего часового пояса'
          }
          maw={280}
          required
          {...form.getInputProps('custom_from')}
        />
      )}
      {form.errors.valid_from && (
        <Text size="sm" c="red.9">
          {form.errors.valid_from}
        </Text>
      )}
    </Stack>
  )
}
