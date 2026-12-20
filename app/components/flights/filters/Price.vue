<script setup lang="ts">
  const props = withDefaults(defineProps<{ bounds: { min: number; max: number } | null; loading?: boolean }>(), {
    loading: false
  })

  const filters = defineModel<FlightSearchFilters>({ required: true })

  const range = computed(() => props.bounds ?? { min: 0, max: 1000 })

  const priceRange = computed<number[]>({
    get: () => priceFilterRange(filters.value, range.value),
    set: ([priceMin = range.value.min, priceMax = range.value.max]) => {
      filters.value = { ...filters.value, priceMin, priceMax }
    }
  })

  const label = computed(() => {
    const [low = range.value.min, high = range.value.max] = priceRange.value
    return `$${low} – $${high}${high >= range.value.max ? '+' : ''}`
  })

  const step = computed(() => Math.max(1, Math.round((range.value.max - range.value.min) / 50)))
</script>

<template>
  <section v-if="loading || bounds" class="py-5">
    <div class="flex items-baseline justify-between gap-3">
      <h3 class="text-sm font-semibold text-highlighted">Price</h3>
      <USkeleton v-if="loading" class="h-4 w-16" />
      <span v-else class="text-sm whitespace-nowrap text-muted tabular-nums">{{ label }}</span>
    </div>
    <USkeleton v-if="loading" class="mt-4 h-1.5 w-full rounded-full" />
    <USlider
      v-else
      v-model="priceRange"
      :min="range.min"
      :max="range.max"
      :step="step"
      :min-steps-between-thumbs="1"
      class="mt-4"
      aria-label="Price range"
    />
  </section>
</template>
