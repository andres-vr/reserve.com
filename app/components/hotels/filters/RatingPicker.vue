<script setup lang="ts">
  const filters = defineModel<HotelSearchFilters>({ required: true })

  const { ratingThresholds, filtersLoading } = useHotelSearch()

  const open = ref(false)

  const minRating = computed({
    get: () => filters.value.minRating,
    set: (value: number | undefined) => {
      filters.value = { ...filters.value, minRating: value }
    }
  })

  const label = computed(() => (filters.value.minRating === undefined ? 'Any rating' : `${filters.value.minRating}+`))
</script>

<template>
  <USkeleton v-if="filtersLoading" class="h-9 w-24 shrink-0 rounded-lg" />

  <UPopover v-else-if="ratingThresholds.length" v-model:open="open">
    <UButton
      icon="i-lucide-star"
      :label="label"
      color="neutral"
      variant="ghost"
      size="sm"
      class="h-9 cursor-pointer justify-start px-3"
      trailing-icon="i-lucide-chevron-down"
      :ui="{ base: 'text-default', leadingIcon: 'size-4 text-primary', trailingIcon: 'size-3.5 text-muted' }"
    />

    <template #content>
      <UCard class="w-64 max-w-[calc(100vw-2rem)]" :ui="{ body: 'p-4 sm:p-4' }">
        <h3 class="text-sm font-semibold text-highlighted">Guest rating</h3>
        <HotelsFiltersRatingOptions v-model="minRating" class="mt-3" />
      </UCard>
    </template>
  </UPopover>
</template>
