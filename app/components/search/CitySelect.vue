<script setup lang="ts">
  defineProps<{
    modelValue: City | null
    invalid?: boolean
  }>()

  const emit = defineEmits<{
    'update:modelValue': [city: City]
  }>()

  const items = computed<PlaceSelectItem<City>[]>(() =>
    [...cities]
      .sort((a, b) => b.population - a.population || a.name.localeCompare(b.name, 'en'))
      .map((city) => {
        const countryName = countryNameFromCode(city.countryCode)
        return {
          value: city,
          label: city.name,
          search: `${city.name} ${countryName} ${city.countryCode}`,
          flag: city.countryCode,
          trailing: countryName
        }
      })
  )

  function formatLabel(city: City) {
    return `${city.name}, ${countryNameFromCode(city.countryCode)}`
  }
</script>

<template>
  <SearchPlaceSelect
    :model-value="modelValue"
    :items="items"
    :invalid="invalid"
    icon="i-lucide-map-pin"
    placeholder="Where to?"
    search-placeholder="Search cities"
    empty-text="No cities found"
    :format-label="formatLabel"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
