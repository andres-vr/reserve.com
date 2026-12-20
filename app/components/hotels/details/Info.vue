<script setup lang="ts">
  const props = defineProps<{ details: HotelDetails }>()

  const description = computed(() => (props.details.description ? stripHtml(props.details.description) : ''))

  const starRating = computed(() => props.details.starRating ?? null)

  const yesNo = (value: boolean | null | undefined) => (value == null ? '' : value ? 'Yes' : 'No')

  const infoRows = computed(() =>
    [
      { label: 'Property type', value: props.details.lodgingType ?? '' },
      { label: 'Phone', value: props.details.phone ?? '' },
      { label: 'Check-in', value: props.details.checkInTime ?? '' },
      { label: 'Check-out', value: props.details.checkOutTime ?? '' },
      { label: 'Children allowed', value: yesNo(props.details.childAllowed) },
      { label: 'Pets allowed', value: yesNo(props.details.petsAllowed) }
    ].filter((row) => row.value.length > 0)
  )
</script>

<template>
  <div class="space-y-6">
    <AppReadMore v-if="description" :text="description" :lines="4" />

    <div v-if="starRating != null || details.rating != null" class="flex flex-wrap items-center gap-x-6 gap-y-2">
      <div v-if="starRating != null" class="flex items-center gap-2">
        <span class="text-xs text-muted">Star rating</span>
        <HotelsStarRating :rating="starRating" class="text-sm font-medium text-highlighted" />
      </div>
      <div v-if="details.rating != null" class="flex items-center gap-2">
        <span class="text-xs text-muted">Guest rating</span>
        <HotelsRatingBadge :score="details.rating" :count="details.reviewCount" />
      </div>
    </div>

    <dl v-if="infoRows.length" class="grid grid-cols-1 gap-y-3 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-4">
      <div v-for="row in infoRows" :key="row.label" class="min-w-0">
        <dt class="text-xs text-muted">{{ row.label }}</dt>
        <dd class="mt-1 break-words text-sm font-medium text-highlighted">{{ row.value }}</dd>
      </div>
    </dl>
  </div>
</template>
