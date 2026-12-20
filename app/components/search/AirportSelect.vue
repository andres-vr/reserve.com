<script setup lang="ts">
  withDefaults(
    defineProps<{
      modelValue: FlightLocation | null
      invalid?: boolean
      icon?: string
      placeholder?: string
    }>(),
    {
      invalid: false,
      icon: 'i-lucide-plane',
      placeholder: 'Airport or city'
    }
  )

  const emit = defineEmits<{
    'update:modelValue': [location: FlightLocation]
  }>()

  const picker = ref<{ openPicker: () => void } | null>(null)

  const items = computed<PlaceSelectItem<FlightLocation>[]>(() =>
    [...flightLocations]
      .sort((a, b) => b.members - a.members || a.name.localeCompare(b.name, 'en'))
      .map((location) => ({
        value: location,
        label: location.name,
        description: `${location.cityName}, ${location.country}`,
        search: `${location.name} ${location.code} ${location.cityName} ${location.country} ${location.countryCode}`,
        flag: location.countryCode,
        trailing: `(${location.code})`
      }))
  )

  function formatLabel(location: FlightLocation) {
    return `${location.name} (${location.code})`
  }

  function openPicker() {
    picker.value?.openPicker()
  }

  defineExpose({ openPicker })
</script>

<template>
  <SearchPlaceSelect
    ref="picker"
    :model-value="modelValue"
    :items="items"
    :invalid="invalid"
    :icon="icon"
    :placeholder="placeholder"
    search-placeholder="Search city, country or airport code"
    empty-text="No airports found"
    size="lg"
    trailing-class="text-sm font-semibold text-highlighted"
    :format-label="formatLabel"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
