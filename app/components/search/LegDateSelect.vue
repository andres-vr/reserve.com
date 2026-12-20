<script setup lang="ts">
  import { getLocalTimeZone, parseDate, today } from '@internationalized/date'
  import type { DateValue } from '@internationalized/date'
  import type { DateRange } from 'reka-ui'
  import dayjs from 'dayjs'

  const props = defineProps<{
    modelValue: string | null
    minDate?: string | null
    maxDate?: string | null
    invalid?: boolean
  }>()

  const emit = defineEmits<{
    'update:modelValue': [date: string | null]
  }>()

  const open = ref(false)

  const earliestDate = today(getLocalTimeZone())
  const latestDate = earliestDate.add({ months: DATE_HORIZON_MONTHS })

  const minDate = computed(() => {
    if (props.minDate == null || props.minDate <= earliestDate.toString()) {
      return earliestDate
    }
    return parseDate(props.minDate)
  })

  const maxDate = computed(() => {
    if (props.maxDate == null || props.maxDate >= latestDate.toString()) {
      return latestDate
    }
    return parseDate(props.maxDate)
  })

  const selected = computed<DateValue | undefined>(() => (props.modelValue ? parseDate(props.modelValue) : undefined))

  const label = computed(() => (props.modelValue ? dayjs(props.modelValue).format('ddd, MMM D, YYYY') : 'Add date'))

  function select(value: DateValue | DateRange | DateValue[] | null | undefined) {
    if (!value || Array.isArray(value) || 'start' in value) {
      return
    }
    emit('update:modelValue', value.toString())
    open.value = false
  }
</script>

<template>
  <UPopover v-model:open="open">
    <UButton
      icon="i-lucide-calendar"
      :label="label"
      color="neutral"
      variant="ghost"
      class="h-11 w-full cursor-pointer justify-start px-4"
      :class="{ 'ring-2 ring-red-500': invalid }"
      :ui="{ base: 'text-default', leadingIcon: 'size-4 text-primary' }"
    />

    <template #content>
      <UCard class="w-80 max-w-[calc(100vw-2rem)]" :ui="{ body: 'p-4 sm:p-4' }">
        <UCalendar
          :model-value="selected"
          :min-value="minDate"
          :max-value="maxDate"
          :initial-focus="true"
          size="lg"
          class="mx-auto"
          @update:model-value="select"
        />
      </UCard>
    </template>
  </UPopover>
</template>
