<script setup lang="ts">
  withDefaults(
    defineProps<{
      airlines: { code: string; name: string }[]
      loading?: boolean
      priceBounds: { min: number; max: number } | null
      departureBounds: { min: number; max: number } | null
      arrivalBounds: { min: number; max: number } | null
      stopOptions: { label: string; value: number }[]
    }>(),
    { loading: false }
  )

  const filters = defineModel<FlightSearchFilters>({ required: true })
  const selected = defineModel<string[]>('selected', { required: true })

  function clearFilters() {
    filters.value = { ...ANY_PRICE }
    selected.value = []
  }
</script>

<template>
  <div class="divide-y divide-default rounded-2xl border border-default bg-default px-5">
    <FlightsFiltersAirlines v-model="selected" :airlines="airlines" :loading="loading" />
    <FlightsFiltersPrice v-model="filters" :bounds="priceBounds" :loading="loading" />
    <FlightsFiltersTimeRange
      v-model="filters"
      label="Departure time"
      min-key="departureMin"
      max-key="departureMax"
      :bounds="departureBounds"
      :loading="loading"
    />
    <FlightsFiltersTimeRange
      v-model="filters"
      label="Arrival time"
      min-key="arrivalMin"
      max-key="arrivalMax"
      :bounds="arrivalBounds"
      :loading="loading"
    />
    <FlightsFiltersStops v-model="filters" :options="stopOptions" :loading="loading" />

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
