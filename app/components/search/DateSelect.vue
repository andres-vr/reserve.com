<script setup lang="ts">
  import { getLocalTimeZone, parseDate, today } from '@internationalized/date'
  import type { DateValue } from '@internationalized/date'
  import type { DateRange } from 'reka-ui'
  import dayjs from 'dayjs'

  const props = withDefaults(
    defineProps<{
      modelValue: DatesSelection
      invalid?: boolean
      single?: boolean
    }>(),
    { invalid: false, single: false }
  )

  const emit = defineEmits<{
    'update:modelValue': [dates: DatesSelection]
  }>()

  const open = ref(false)

  const minDate = today(getLocalTimeZone())
  const maxDate = minDate.add({ months: DATE_HORIZON_MONTHS })

  const range = computed<DatesRange>(() => ({
    start: props.modelValue.start ? parseDate(props.modelValue.start) : undefined,
    end: props.modelValue.end ? parseDate(props.modelValue.end) : undefined
  }))

  const label = computed<string>(() => {
    if (props.single) {
      return props.modelValue.start ? dayjs(props.modelValue.start).format('ddd, MMM D, YYYY') : 'Add date'
    }

    if (props.modelValue.start && props.modelValue.end) {
      return `${formatShortDate(props.modelValue.start)} – ${dayjs(props.modelValue.end).format('MMM D, YYYY')}`
    }

    if (props.modelValue.start) {
      return `From ${formatShortDate(props.modelValue.start)}`
    }

    return 'Add dates'
  })

  const calendarValue = computed(() => (props.single ? range.value.start : range.value))

  function onCalendarSelect(value: DateValue | DateRange | DateValue[] | null | undefined) {
    if (!value || Array.isArray(value)) {
      return
    }
    if (props.single) {
      if ('start' in value) {
        return
      }
      emit('update:modelValue', { start: value.toString(), end: null })
      open.value = false
      return
    }
    if (!('start' in value)) {
      return
    }
    emit('update:modelValue', {
      start: value.start?.toString() ?? null,
      end: value.end?.toString() ?? null
    })
    if (value.end) {
      open.value = false
    }
  }

  function openPicker() {
    open.value = true
  }

  defineExpose({ openPicker })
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
      <UCard class="w-[44rem] max-w-[calc(100vw-2rem)]" :ui="{ body: 'p-5 sm:p-5' }">
        <UCalendar
          :model-value="calendarValue"
          :range="!single"
          :min-value="minDate"
          :max-value="maxDate"
          :number-of-months="2"
          :year-controls="false"
          :initial-focus="true"
          size="lg"
          class="mx-auto"
          @update:model-value="onCalendarSelect"
        />
      </UCard>
    </template>
  </UPopover>
</template>
