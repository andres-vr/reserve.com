<script setup lang="ts">
  const filters = defineModel<HotelSearchFilters>({ required: true })

  const { ratingThresholds, filtersLoading } = useHotelSearch()

  const minRating = computed({
    get: () => filters.value.minRating,
    set: (value: number | undefined) => {
      filters.value = { ...filters.value, minRating: value }
    }
  })
</script>

<template>
  <section v-if="filtersLoading || ratingThresholds.length" class="py-5">
    <h3 class="text-sm font-semibold text-highlighted">Guest rating</h3>
    <HotelsFiltersRatingOptions v-model="minRating" class="mt-3" />
  </section>
</template>
