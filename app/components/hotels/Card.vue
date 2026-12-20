<script setup lang="ts">
  import { sift, unique } from 'radashi'

  const props = defineProps<{ hotel: Hotel }>()

  const emit = defineEmits<{ select: []; prefetch: [] }>()

  const searchStore = useSearchStore()
  const { data: details } = useHotelDetails(() => props.hotel.hotelId, false)

  const activeImage = ref(0)
  const root = ref<HTMLElement | null>(null)
  const prefetched = ref(false)
  let observer: IntersectionObserver | null = null

  const images = computed(() => hotelCardImages(props.hotel, details.value?.hotel.images ?? []))

  function onCarouselSelect(index: number) {
    activeImage.value = index
  }

  function triggerPrefetch() {
    if (prefetched.value) {
      return
    }
    prefetched.value = true
    emit('prefetch')
  }

  onMounted(() => {
    if (!import.meta.client || typeof IntersectionObserver === 'undefined') {
      return
    }
    observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) {
          return
        }
        triggerPrefetch()
        observer?.disconnect()
        observer = null
      },
      { rootMargin: '200px' }
    )
    if (root.value) {
      observer.observe(root.value)
    }
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
  })

  function onImageClick(event: MouseEvent) {
    const target = event.target instanceof Element ? event.target : null
    if (!target?.closest('button')) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
  }

  const location = computed(() => {
    const city = props.hotel.city?.trim()
    const country = hotelCountryName(props.hotel)
    if (city && country) {
      return `${city}, ${country}`
    }
    return city || country || props.hotel.address?.trim() || ''
  })

  const amenities = computed(() =>
    unique(sift(props.hotel.rooms.flatMap((room) => room.amenities.map((amenity) => amenity.trim()))), (amenity) =>
      amenity.toLowerCase()
    )
  )
  const visibleAmenities = computed(() => amenities.value.slice(0, 3))

  const nights = computed(() => stayNights(searchStore.dates))

  const cheapestOffer = computed(() => hotelCheapestOffer(props.hotel))

  const totalPrice = computed(() => (cheapestOffer.value ? hotelOfferPrice(cheapestOffer.value) : null))

  const perNightPrice = computed(() => {
    const total = cheapestOffer.value?.totalAmount
    if (total == null) {
      return null
    }
    return formatUsd(total / nights.value)
  })

  const ratingLabel = computed(() => {
    const value = props.hotel.rating
    if (value == null) {
      return null
    }
    switch (Math.min(9, Math.floor(value))) {
      case 9:
        return 'Excellent'
      case 8:
        return 'Very good'
      case 7:
        return 'Good'
      case 6:
        return 'Pleasant'
      default:
        return 'Okay'
    }
  })

  const reviewCount = computed(() => {
    const count = props.hotel.reviewCount
    return count ? new Intl.NumberFormat('en-US').format(count) : null
  })

  const boardLabel = computed(() => cheapestOffer.value?.boardName ?? cheapestOffer.value?.boardType ?? null)
  const refundable = computed(() => cheapestOffer.value?.isRefundable ?? null)
  const paymentLabels = computed(() => (cheapestOffer.value?.paymentTypes ?? []).map(hotelPaymentTypeLabel))
</script>

<template>
  <div ref="root" class="min-w-0 sm:h-36">
    <UCard as="article" class="h-full min-w-0" :ui="{ root: 'rounded-xl overflow-hidden', body: 'h-full p-0 sm:p-0' }">
      <ULink
        :to="`/hotels/${hotel.hotelId}`"
        class="flex h-full min-w-0 flex-col sm:flex-row"
        @click="emit('select')"
        @pointerenter="triggerPrefetch"
        @focus="triggerPrefetch"
      >
        <div
          class="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-muted sm:aspect-auto sm:h-full sm:w-52 lg:w-56"
          @click="onImageClick"
        >
          <UCarousel
            v-if="images.length"
            :items="images"
            :arrows="images.length > 1"
            @select="onCarouselSelect"
            :ui="{
              root: 'size-full',
              viewport: 'size-full',
              container: 'size-full ms-0',
              item: 'size-full ps-0',
              controls: 'pointer-events-none absolute inset-0',
              arrows: 'pointer-events-auto absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between',
              prev: 'static translate-y-0 size-7 justify-center rounded-full bg-default/90 p-0 text-highlighted shadow-sm',
              next: 'static translate-y-0 size-7 justify-center rounded-full bg-default/90 p-0 text-highlighted shadow-sm'
            }"
          >
            <template #default="{ item }">
              <NuxtImg :src="item" :alt="hotel.name" class="size-full object-cover" loading="lazy" />
            </template>
          </UCarousel>
          <div v-else class="flex size-full items-center justify-center">
            <UIcon name="i-lucide-image" class="size-6 text-muted" />
          </div>
          <span
            v-if="hotelChainLogo(hotel.name)"
            class="absolute end-2 top-2 flex size-6 items-center justify-center rounded-md bg-default/90 p-1 shadow-sm backdrop-blur"
          >
            <HotelsChainLogo :name="hotel.name" class="size-full" />
          </span>
          <span
            v-if="images.length > 1"
            class="pointer-events-none absolute bottom-2 end-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white"
          >
            {{ activeImage + 1 }}/{{ images.length }}
          </span>
        </div>

        <div class="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:flex-row sm:gap-3 sm:p-3.5">
          <div class="flex min-w-0 flex-1 flex-col gap-2">
            <div class="min-w-0">
              <h3 class="truncate text-base leading-tight font-bold text-highlighted">{{ hotel.name }}</h3>
              <div class="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                <HotelsStarRating
                  v-if="hotel.starRating"
                  :rating="hotel.starRating ?? 0"
                  class="shrink-0 font-medium text-highlighted"
                />
                <span v-if="location" class="flex min-w-0 items-center gap-1">
                  <UIcon name="i-lucide-map-pin" class="size-3 shrink-0" />
                  <span class="truncate">{{ location }}</span>
                </span>
              </div>
            </div>

            <div
              v-if="visibleAmenities.length"
              class="flex min-w-0 flex-wrap items-center gap-1.5 sm:flex-nowrap sm:overflow-hidden"
            >
              <UBadge
                v-for="(amenity, index) in visibleAmenities"
                :key="`${amenity}-${index}`"
                :icon="hotelAmenityIcon(amenity)"
                :label="amenity"
                color="neutral"
                variant="outline"
                size="sm"
                class="h-6 max-w-full min-w-0 shrink-0 bg-white px-1.5 text-[11px]"
                :ui="{ leadingIcon: 'size-3 shrink-0 text-primary' }"
              />
            </div>

            <div
              v-if="refundable !== null || paymentLabels.length || boardLabel"
              class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-medium sm:flex-nowrap sm:overflow-hidden"
            >
              <span v-if="refundable" class="max-w-full shrink-0 whitespace-nowrap text-success">
                Fully refundable
              </span>
              <span v-else-if="refundable === false" class="max-w-full shrink-0 whitespace-nowrap text-muted">
                Non-refundable
              </span>
              <span
                v-for="label in paymentLabels"
                :key="label"
                class="max-w-full shrink-0 whitespace-nowrap text-muted"
              >
                {{ label }}
              </span>
              <span v-if="boardLabel" class="min-w-0 max-w-full truncate text-muted">{{ boardLabel }}</span>
            </div>
          </div>

          <div
            class="flex min-w-0 flex-wrap items-end justify-between gap-x-3 gap-y-1.5 text-end sm:shrink-0 sm:flex-col sm:items-end sm:justify-between sm:gap-1.5"
          >
            <div v-if="hotel.rating != null" class="flex min-w-0 items-center gap-2">
              <UBadge
                :label="hotel.rating.toFixed(1)"
                :color="hotelRatingColor(hotel.rating)"
                variant="solid"
                class="shrink-0 rounded-md"
              />
              <div class="min-w-0 leading-tight">
                <p v-if="ratingLabel" class="text-xs font-semibold text-highlighted">{{ ratingLabel }}</p>
                <p v-if="reviewCount" class="text-[11px] whitespace-nowrap text-muted">{{ reviewCount }} reviews</p>
              </div>
            </div>

            <div class="min-w-0 text-end sm:shrink-0">
              <template v-if="totalPrice">
                <p class="text-lg leading-tight font-bold text-highlighted">{{ totalPrice }}</p>
                <p class="text-[11px] text-muted">
                  for {{ pluralize(nights, 'night', 'nights') }}
                  <template v-if="hotel.offers.length > 1">
                    · {{ pluralize(hotel.offers.length, 'rate', 'rates') }}
                  </template>
                </p>
                <p v-if="perNightPrice" class="text-[11px] text-muted">{{ perNightPrice }} per night</p>
              </template>
              <p v-else class="text-xs text-muted">Price on request</p>
            </div>
          </div>
        </div>
      </ULink>
    </UCard>
  </div>
</template>
