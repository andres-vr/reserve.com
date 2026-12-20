<script setup lang="ts">
  const props = withDefaults(defineProps<{ options: { label: string; value: number }[]; loading?: boolean }>(), {
    loading: false
  })

  const filters = defineModel<FlightSearchFilters>({ required: true })

  const allOptions = computed(() => [{ label: 'Any', value: undefined }, ...props.options])

  function isSelected(value: number | undefined) {
    return filters.value.maxStops === value
  }
</script>

<template>
  <section v-if="loading || options.length > 1" class="py-5">
    <h3 class="text-sm font-semibold text-highlighted">Stops</h3>
    <div v-if="loading" class="mt-3 flex flex-wrap gap-2">
      <USkeleton v-for="n in 4" :key="n" class="h-8 w-16 rounded-full" />
    </div>
    <div v-else class="mt-3 flex flex-wrap gap-2">
      <UButton
        v-for="option in allOptions"
        :key="option.label"
        :label="option.label"
        size="sm"
        :color="isSelected(option.value) ? 'primary' : 'neutral'"
        :variant="isSelected(option.value) ? 'solid' : 'soft'"
        class="rounded-full"
        @click="filters = { ...filters, maxStops: option.value }"
      />
    </div>
  </section>
</template>
