<script setup lang="ts">
  const props = defineProps<{ hotel?: Hotel; score?: number | null; count?: number | null }>()

  const numberFormat = new Intl.NumberFormat('en-US')

  const value = computed(() => props.score ?? props.hotel?.rating ?? null)
  const reviewCount = computed(() => props.count ?? props.hotel?.reviewCount ?? null)
</script>

<template>
  <div v-if="value !== null" class="flex items-center gap-2">
    <UBadge :label="value.toFixed(1)" :color="hotelRatingColor(value)" variant="solid" class="rounded-md" />
    <span v-if="reviewCount" class="text-sm whitespace-nowrap text-muted"
      >({{ numberFormat.format(reviewCount) }})</span
    >
  </div>
</template>
