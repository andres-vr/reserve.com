<script setup lang="ts">
  import { sift, unique } from 'radashi'

  const props = defineProps<{ details: HotelDetails }>()

  const amenities = computed(() => {
    const items = unique(sift(props.details.facilityItems.map((item) => item.label)))
    if (items.length) {
      return items
    }
    return unique(sift(props.details.facilities))
  })
</script>

<template>
  <div class="flex flex-wrap content-start gap-2">
    <UBadge
      v-for="amenity in amenities"
      :key="amenity"
      :icon="hotelAmenityIcon(amenity)"
      :label="amenity"
      color="neutral"
      variant="outline"
      size="md"
      class="max-w-full min-w-0 bg-white"
      :ui="{ leadingIcon: 'shrink-0 text-primary' }"
    />
  </div>
</template>
