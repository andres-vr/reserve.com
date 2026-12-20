<script setup lang="ts">
  const filters = defineModel<HotelSearchFilters>({ required: true })

  const { priceBounds, filtersLoading } = useHotelSearch()
  const bounds = computed(() => priceBounds.value ?? { min: 0, max: 500 })

  const priceRange = computed<number[]>({
    get: () => priceFilterRange(filters.value, bounds.value),
    set: ([priceMin = bounds.value.min, priceMax = bounds.value.max]) => {
      filters.value = { ...filters.value, priceMin, priceMax }
    }
  })

  const label = computed(() => {
    const [low = bounds.value.min, high = bounds.value.max] = priceRange.value
    return `$${low} – $${high}${high >= bounds.value.max ? '+' : ''}`
  })
</script>

<template>
  <section v-if="filtersLoading || priceBounds" class="py-5">
    <div class="flex items-baseline justify-between gap-3">
      <h3 class="text-sm font-semibold text-highlighted">Price per night</h3>
      <USkeleton v-if="filtersLoading" class="h-4 w-16" />
      <span v-else class="text-sm whitespace-nowrap text-muted">{{ label }}</span>
    </div>
    <USkeleton v-if="filtersLoading" class="mt-4 h-1.5 w-full rounded-full" />
    <USlider
      v-else
      v-model="priceRange"
      :min="bounds.min"
      :max="bounds.max"
      :step="10"
      :min-steps-between-thumbs="1"
      class="mt-4"
      aria-label="Price range per night"
    />
  </section>
</template>
