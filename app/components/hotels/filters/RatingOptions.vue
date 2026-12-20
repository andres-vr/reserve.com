<script setup lang="ts">
  const rating = defineModel<number | undefined>({ required: true })

  const { ratingThresholds, filtersLoading } = useHotelSearch()

  const options = computed(() => [
    { label: 'Any', value: undefined, color: 'neutral' as const },
    ...ratingThresholds.value.map((value) => ({
      label: `${value}+`,
      value,
      color: hotelRatingFilterColor(value)
    }))
  ])
</script>

<template>
  <div v-if="filtersLoading" class="flex flex-wrap gap-2">
    <USkeleton v-for="n in 4" :key="n" class="h-8 w-14 rounded-full" />
  </div>
  <div v-else class="flex flex-wrap gap-2">
    <UButton
      v-for="option in options"
      :key="option.label"
      :label="option.label"
      size="sm"
      :color="option.color"
      :variant="rating === option.value ? 'solid' : 'soft'"
      class="rounded-full"
      @click="rating = option.value"
    />
  </div>
</template>
