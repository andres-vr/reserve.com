<script setup lang="ts">
  const filters = defineModel<HotelSearchFilters>({ required: true })
  const sort = defineModel<HotelSearchSort>('sort', { required: true })
  const { priceBounds } = useHotelSearch()

  const hasActiveFilters = computed(() => {
    return (
      priceFilterActive(filters.value, priceBounds.value) ||
      filters.value.minRating !== undefined ||
      filters.value.chains.length > 0 ||
      filters.value.types.length > 0
    )
  })

  function clearFilters() {
    filters.value = { ...DEFAULT_HOTEL_FILTERS }
    sort.value = 'recommended'
  }
</script>

<template>
  <div
    class="flex items-center gap-1 overflow-x-auto rounded-2xl border border-default bg-default/95 p-1.5 shadow-lg backdrop-blur"
  >
    <HotelsFiltersPricePicker v-model="filters" />
    <HotelsFiltersRatingPicker v-model="filters" />
    <HotelsFiltersSortPicker v-model:sort="sort" />

    <UButton
      v-if="hasActiveFilters"
      label="Clear"
      icon="i-lucide-x"
      color="neutral"
      variant="ghost"
      size="sm"
      class="h-9 shrink-0 cursor-pointer px-3"
      @click="clearFilters"
    />
  </div>
</template>
