<script setup lang="ts">
  const props = defineProps<{
    reviews: HotelReviews
    rating?: number | null
    reviewCount?: number | null
  }>()

  const summary = computed(() => props.reviews.summary ?? null)
  const reviewList = computed(() => props.reviews.reviews)
  const categories = computed(() => summary.value?.categories ?? [])
  const pros = computed(() => summary.value?.pros ?? [])
  const cons = computed(() => summary.value?.cons ?? [])
  const hasSummaryPoints = computed(() => pros.value.length > 0 || cons.value.length > 0)
</script>

<template>
  <div class="space-y-6">
    <div v-if="rating != null" class="flex flex-wrap items-center gap-3">
      <HotelsRatingBadge :score="rating" :count="reviewCount" />
      <p class="text-sm text-muted">
        {{ pluralize(reviewList.length, 'guest review', 'guest reviews') }}
      </p>
    </div>

    <div v-if="hasSummaryPoints" class="grid gap-4 sm:grid-cols-2">
      <div v-if="pros.length" class="rounded-xl border border-default p-4">
        <p class="flex items-center gap-1.5 text-sm font-semibold text-highlighted">
          <UIcon name="i-lucide-thumbs-up" class="size-4 text-green-600" />
          Guests liked
        </p>
        <ul class="mt-2 space-y-1.5">
          <li v-for="item in pros" :key="item" class="break-words text-sm text-muted">{{ item }}</li>
        </ul>
      </div>
      <div v-if="cons.length" class="rounded-xl border border-default p-4">
        <p class="flex items-center gap-1.5 text-sm font-semibold text-highlighted">
          <UIcon name="i-lucide-thumbs-down" class="size-4 text-red-500" />
          Guests mentioned
        </p>
        <ul class="mt-2 space-y-1.5">
          <li v-for="item in cons" :key="item" class="break-words text-sm text-muted">{{ item }}</li>
        </ul>
      </div>
    </div>

    <div v-if="categories.length">
      <h3 class="text-sm font-semibold text-highlighted">Category ratings</h3>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div v-for="category in categories" :key="category.name" class="rounded-xl border border-default p-4">
          <div class="flex items-center justify-between gap-3">
            <p class="text-sm font-medium text-highlighted">{{ category.name }}</p>
            <HotelsRatingBadge v-if="category.rating != null" :score="category.rating" />
          </div>
          <p v-if="category.description" class="mt-1.5 text-xs leading-relaxed text-muted">
            {{ category.description }}
          </p>
        </div>
      </div>
    </div>

    <div v-if="reviewList.length">
      <h3 class="text-sm font-semibold text-highlighted">Guest reviews</h3>
      <div class="mt-3 space-y-3">
        <HotelsDetailsReviewCard v-for="review in reviewList" :key="review.id" :review="review" />
      </div>
    </div>

    <p v-else-if="!categories.length && !hasSummaryPoints" class="text-sm text-muted">No reviews yet.</p>
  </div>
</template>
