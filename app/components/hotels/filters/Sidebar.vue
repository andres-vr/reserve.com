<script setup lang="ts">
  const filters = defineModel<HotelSearchFilters>({ required: true })
  const sort = defineModel<HotelSearchSort>('sort', { required: true })

  function clearFilters() {
    filters.value = { ...DEFAULT_HOTEL_FILTERS }
  }
</script>

<template>
  <div class="divide-y divide-default rounded-2xl border border-default bg-default px-5">
    <HotelsFiltersPrice v-model="filters" />
    <HotelsFiltersPropertyType v-model="filters" />
    <HotelsFiltersGuestRating v-model="filters" />
    <HotelsFiltersChains v-model="filters" />

    <section class="py-5">
      <h3 class="text-sm font-semibold text-highlighted">Sort by</h3>
      <USelect v-model="sort" :items="HOTEL_SORT_OPTIONS" class="mt-3 w-full" />
    </section>

    <div class="py-5">
      <UButton
        label="Clear all filters"
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="clearFilters"
      />
    </div>
  </div>
</template>
