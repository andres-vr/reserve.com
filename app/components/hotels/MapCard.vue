<script setup lang="ts">
  import { sift } from 'radashi'

  const props = defineProps<{
    hotel: Hotel
    selected?: boolean
  }>()

  const emit = defineEmits<{ select: []; open: []; prefetch: [] }>()

  const cheapestOffer = computed(() => hotelCheapestOffer(props.hotel))

  const location = computed(() => sift([props.hotel.city ?? '', hotelCountryName(props.hotel) ?? '']).join(', '))

  const image = computed(() => hotelCardImages(props.hotel)[0] ?? null)

  const price = computed(() => {
    const offer = cheapestOffer.value
    return offer ? hotelOfferPrice(offer) : null
  })
</script>

<template>
  <UCard
    as="article"
    class="w-full min-w-0 cursor-pointer transition-shadow"
    :class="{ 'ring-2 ring-primary': selected }"
    :ui="{ root: 'rounded-xl bg-white', body: 'p-3 sm:p-3' }"
    @click="emit('select')"
  >
    <NuxtImg
      v-if="image"
      :src="image"
      :alt="hotel.name"
      class="h-36 w-full overflow-hidden rounded-lg bg-muted object-cover"
      loading="lazy"
    />
    <div v-else class="flex h-36 w-full items-center justify-center rounded-lg bg-muted">
      <UIcon name="i-lucide-image" class="size-6 text-muted" />
    </div>

    <div class="mt-2.5 flex min-w-0 items-start justify-between gap-3">
      <div class="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        <h3 class="flex w-full min-w-0 max-w-full items-center gap-1.5 truncate text-sm font-semibold text-highlighted">
          <HotelsChainLogo v-if="hotelChainLogo(hotel.name)" :name="hotel.name" class="size-4 shrink-0" />
          <span class="truncate">{{ hotel.name }}</span>
        </h3>

        <p class="flex w-full min-w-0 max-w-full items-center gap-1 truncate text-xs text-muted">
          <UIcon name="i-lucide-map-pin" class="size-3 shrink-0" />
          <span class="truncate">{{ location }}</span>
        </p>

        <ULink
          :to="`/hotels/${hotel.hotelId}`"
          class="mt-1 inline-flex text-sm font-medium text-primary"
          @click.stop="emit('open')"
          @pointerenter="emit('prefetch')"
          @focus="emit('prefetch')"
        >
          View details →
        </ULink>
      </div>

      <div class="flex min-w-0 max-w-[50%] shrink-0 flex-col items-end gap-1 text-end">
        <HotelsRatingBadge :hotel="hotel" />
        <HotelsStarRating v-if="hotel.starRating" :rating="hotel.starRating" class="text-xs font-medium" />
        <p v-if="price" class="text-sm">
          <span class="font-semibold text-highlighted">{{ price }}</span>
          <span class="text-xs text-muted"> total</span>
        </p>
        <p v-else class="text-xs text-muted">No rates</p>
      </div>
    </div>
  </UCard>
</template>
