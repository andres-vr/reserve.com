<script setup lang="ts">
  import { toggle } from 'radashi'

  const filters = defineModel<HotelSearchFilters>({ required: true })

  const { availableTypes, filtersLoading } = useHotelSearch()

  const typeOptions: { label: string; value: HotelPropertyType }[] = [
    { label: 'Hotels', value: 'hotel' },
    { label: 'Hostels', value: 'hostel' }
  ]

  const visibleOptions = computed(() => typeOptions.filter((option) => availableTypes.value.includes(option.value)))

  function isTypeSelected(type: HotelPropertyType) {
    return filters.value.types.includes(type)
  }

  function toggleType(type: HotelPropertyType) {
    filters.value = { ...filters.value, types: toggle(filters.value.types, type) }
  }
</script>

<template>
  <section v-if="filtersLoading || visibleOptions.length" class="py-5">
    <h3 class="text-sm font-semibold text-highlighted">Property type</h3>
    <div v-if="filtersLoading" class="mt-3 flex gap-2">
      <USkeleton v-for="n in 2" :key="n" class="h-7 w-16 rounded-lg" />
    </div>
    <div v-else class="mt-3 flex flex-wrap gap-2">
      <button
        v-for="option in visibleOptions"
        :key="option.value"
        type="button"
        class="flex h-7 cursor-pointer items-center justify-center rounded-lg border px-3 text-[11px] transition-colors"
        :class="
          isTypeSelected(option.value)
            ? 'border-primary bg-primary/10 text-primary'
            : 'border-default text-muted hover:bg-elevated hover:text-highlighted'
        "
        :aria-pressed="isTypeSelected(option.value)"
        @click="toggleType(option.value)"
      >
        {{ option.label }}
      </button>
    </div>
  </section>
</template>
