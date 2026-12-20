<script setup lang="ts">
  const filters = defineModel<HotelSearchFilters>({ required: true })

  const { priceBounds, filtersLoading } = useHotelSearch()
  const bounds = computed(() => priceBounds.value ?? { min: 0, max: 500 })

  const open = ref(false)

  const priceRange = computed<number[]>({
    get: () => priceFilterRange(filters.value, bounds.value),
    set: ([priceMin = bounds.value.min, priceMax = bounds.value.max]) => {
      filters.value = { ...filters.value, priceMin, priceMax }
    }
  })

  const hasPrice = computed(() => priceFilterActive(filters.value, priceBounds.value))

  const label = computed(() => {
    if (!hasPrice.value) {
      return 'Any price'
    }
    return `$${priceRange.value[0]} – $${priceRange.value[1]}`
  })
</script>

<template>
  <USkeleton v-if="filtersLoading" class="h-9 w-28 shrink-0 rounded-lg" />

  <UPopover v-else-if="priceBounds" v-model:open="open">
    <UButton
      icon="i-lucide-banknote"
      :label="label"
      color="neutral"
      variant="ghost"
      size="sm"
      class="h-9 cursor-pointer justify-start px-3"
      trailing-icon="i-lucide-chevron-down"
      :ui="{ base: 'text-default', leadingIcon: 'size-4 text-primary', trailingIcon: 'size-3.5 text-muted' }"
    />

    <template #content>
      <UCard class="w-72 max-w-[calc(100vw-2rem)]" :ui="{ body: 'p-4 sm:p-4' }">
        <div class="flex items-baseline justify-between gap-3">
          <h3 class="text-sm font-semibold text-highlighted">Price per night</h3>
          <span class="text-sm whitespace-nowrap text-muted">{{ label }}</span>
        </div>
        <USlider
          v-model="priceRange"
          :min="bounds.min"
          :max="bounds.max"
          :step="10"
          :min-steps-between-thumbs="1"
          class="mt-4"
          aria-label="Price range per night"
        />
        <div class="mt-3 flex justify-end">
          <UButton
            v-if="hasPrice"
            label="Clear"
            color="neutral"
            variant="link"
            size="xs"
            @click="filters = { ...filters, ...ANY_PRICE }"
          />
        </div>
      </UCard>
    </template>
  </UPopover>
</template>
