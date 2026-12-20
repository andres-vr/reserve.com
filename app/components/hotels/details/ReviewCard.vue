<script setup lang="ts">
  defineProps<{ review: HotelReview }>()
</script>

<template>
  <UCard :ui="{ body: 'p-4 sm:p-4' }">
    <div class="flex min-w-0 items-start justify-between gap-3">
      <div class="min-w-0">
        <p v-if="review.headline" class="break-words text-sm font-semibold text-highlighted">{{ review.headline }}</p>
        <p class="mt-0.5 break-words text-xs text-muted">
          <span v-if="review.reviewerName" class="font-medium text-highlighted">{{ review.reviewerName }}</span>
          <template v-if="review.reviewerName && review.date"> · </template>
          <span v-if="review.date">{{ review.date }}</span>
        </p>
      </div>
      <HotelsRatingBadge :score="review.score" class="shrink-0" />
    </div>

    <div v-if="review.pros || review.cons" class="mt-3 grid gap-2 sm:grid-cols-2">
      <p v-if="review.pros" class="flex min-w-0 items-start gap-1.5 text-sm text-muted">
        <UIcon name="i-lucide-thumbs-up" class="mt-0.5 size-3.5 shrink-0 text-green-600" />
        <span class="min-w-0 break-words">{{ review.pros }}</span>
      </p>
      <p v-if="review.cons" class="flex min-w-0 items-start gap-1.5 text-sm text-muted">
        <UIcon name="i-lucide-thumbs-down" class="mt-0.5 size-3.5 shrink-0 text-red-500" />
        <span class="min-w-0 break-words">{{ review.cons }}</span>
      </p>
    </div>
  </UCard>
</template>
