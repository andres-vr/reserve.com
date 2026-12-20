<script setup lang="ts">
  import { clamp } from 'radashi'

  const props = withDefaults(
    defineProps<{
      label: string
      minKey: 'departureMin' | 'arrivalMin'
      maxKey: 'departureMax' | 'arrivalMax'
      bounds: { min: number; max: number } | null
      loading?: boolean
    }>(),
    { loading: false }
  )

  const filters = defineModel<FlightSearchFilters>({ required: true })

  const range = computed(() => props.bounds ?? { min: 0, max: 1439 })

  const timeRange = computed<number[]>({
    get: () => [
      clamp(filters.value[props.minKey] ?? range.value.min, range.value.min, range.value.max),
      clamp(filters.value[props.maxKey] ?? range.value.max, range.value.min, range.value.max)
    ],
    set: (value) => {
      const low = Math.min(value[0] ?? range.value.min, value[1] ?? range.value.max)
      const high = Math.max(value[0] ?? range.value.min, value[1] ?? range.value.max)

      filters.value = {
        ...filters.value,
        [props.minKey]: low <= range.value.min ? undefined : low,
        [props.maxKey]: high >= range.value.max ? undefined : high
      }
    }
  })

  const valueLabel = computed(
    () =>
      `${flightTimeLabel(timeRange.value[0] ?? range.value.min)} – ${flightTimeLabel(timeRange.value[1] ?? range.value.max)}`
  )
</script>

<template>
  <section v-if="loading || bounds" class="py-5">
    <div class="flex items-baseline justify-between gap-3">
      <h3 class="text-sm font-semibold text-highlighted">{{ label }}</h3>
      <USkeleton v-if="loading" class="h-4 w-20" />
      <span v-else class="text-sm whitespace-nowrap text-muted tabular-nums">{{ valueLabel }}</span>
    </div>
    <USkeleton v-if="loading" class="mt-4 h-1.5 w-full rounded-full" />
    <USlider
      v-else
      v-model="timeRange"
      :min="range.min"
      :max="range.max"
      :step="30"
      :min-steps-between-thumbs="1"
      class="mt-4"
      :aria-label="`${label} range`"
    />
  </section>
</template>
