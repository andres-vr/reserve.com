<script setup lang="ts">
  import { sift } from 'radashi'

  const props = defineProps<{ details: HotelDetails }>()

  const coordinates = computed(() => {
    const latitude = props.details.coordinates?.latitude
    const longitude = props.details.coordinates?.longitude
    if (latitude == null || longitude == null || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return null
    }
    return { latitude, longitude }
  })

  const addressLines = computed(() =>
    sift([props.details.address?.trim(), sift([props.details.city, hotelCountryName(props.details)]).join(', ')])
  )

  const mapUrl = computed(() => {
    const query = coordinates.value
      ? `${coordinates.value.latitude},${coordinates.value.longitude}`
      : addressLines.value.join(', ')
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
  })
</script>

<template>
  <div class="grid gap-8 sm:grid-cols-2">
    <div class="space-y-4">
      <div>
        <p class="text-sm font-medium text-highlighted">Address</p>
        <div v-if="addressLines.length" class="mt-2 space-y-0.5 text-sm">
          <p v-for="(line, index) in addressLines" :key="index" class="break-words text-highlighted">{{ line }}</p>
        </div>
        <p v-else class="mt-2 text-sm text-muted">No address available.</p>
      </div>

      <UButton
        v-if="addressLines.length || coordinates"
        :to="mapUrl"
        target="_blank"
        rel="noopener"
        label="Open in Google Maps"
        icon="i-lucide-map"
        color="neutral"
        variant="outline"
        size="sm"
      />
    </div>

    <HotelsDetailsMap
      v-if="coordinates"
      :latitude="coordinates.latitude"
      :longitude="coordinates.longitude"
      :name="details.name"
      class="min-h-64 self-stretch"
    />
  </div>
</template>
