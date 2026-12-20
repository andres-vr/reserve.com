<script setup lang="ts">
  import { sift, unique } from 'radashi'

  type HotelDetailsTab = 'overview' | 'rooms' | 'amenities' | 'location' | 'reviews' | 'policies'

  const route = useRoute()
  const searchStore = useSearchStore()
  const { request, query, search, hotelById } = useHotelSearch()

  const hotelId = computed(() => String(route.params.id))
  const detailsQuery = useHotelDetails(hotelId)

  const hotel = computed<Hotel | null>(() => hotelById(hotelId.value))
  const details = computed(() => detailsQuery.data.value?.hotel ?? null)
  const reviews = computed(() => detailsQuery.data.value?.reviews ?? null)
  const isLoading = computed(() => query.isLoading.value || detailsQuery.isLoading.value)

  const name = computed(() => hotel.value?.name ?? details.value?.name ?? '')
  const starRating = computed(() => hotel.value?.starRating ?? details.value?.starRating ?? null)
  const rating = computed(() => hotel.value?.rating ?? details.value?.rating ?? null)
  const reviewCount = computed(() => hotel.value?.reviewCount ?? details.value?.reviewCount ?? null)

  const countryName = computed(() =>
    hotelCountryName({ countryCode: details.value?.countryCode, country: hotel.value?.country })
  )

  const locationText = computed(() => {
    const parts = [
      details.value?.address ?? hotel.value?.address,
      details.value?.city ?? hotel.value?.city,
      countryName.value
    ]
    return unique(sift(parts)).join(', ')
  })

  const cheapestOffer = computed(() => (hotel.value ? hotelCheapestOffer(hotel.value) : null))

  const gallery = computed(() =>
    uniqueImages([
      ...(details.value?.images ?? []),
      details.value?.mainPhotoUrl,
      details.value?.thumbnailUrl,
      hotel.value?.mainPhoto,
      hotel.value?.thumbnail
    ])
  )

  const galleryOpen = ref(false)
  const activeImage = ref(0)

  const galleryPreviews = computed(() => gallery.value.slice(1, 5))

  function openGallery(index: number) {
    activeImage.value = index
    galleryOpen.value = true
  }

  const hasRooms = computed(() => (hotel.value?.rooms.length ?? 0) > 0 || (hotel.value?.offers.length ?? 0) > 0)

  const hasAmenities = computed(
    () => (details.value?.facilityItems.length ?? 0) > 0 || (details.value?.facilities.length ?? 0) > 0
  )

  const hasLocation = computed(
    () =>
      Boolean(details.value?.address || details.value?.city || details.value?.countryCode || hotel.value?.address) ||
      (details.value?.coordinates?.latitude != null && details.value?.coordinates?.longitude != null)
  )

  const hasReviews = computed(() =>
    [
      reviews.value?.reviews,
      reviews.value?.summary?.categories,
      reviews.value?.summary?.pros,
      reviews.value?.summary?.cons
    ].some((list) => (list?.length ?? 0) > 0)
  )

  const hasPolicies = computed(() => (details.value?.policies.length ?? 0) > 0)

  const tabs = computed<{ label: string; value: HotelDetailsTab; slot: HotelDetailsTab }[]>(() => {
    const candidates: { label: string; value: HotelDetailsTab; visible: boolean }[] = [
      { label: 'Overview', value: 'overview', visible: true },
      { label: 'Rooms & rates', value: 'rooms', visible: hasRooms.value },
      { label: 'Amenities', value: 'amenities', visible: hasAmenities.value },
      { label: 'Location', value: 'location', visible: hasLocation.value },
      { label: 'Reviews', value: 'reviews', visible: hasReviews.value },
      { label: 'Policies', value: 'policies', visible: hasPolicies.value }
    ]
    return candidates
      .filter((tab) => tab.visible)
      .map((tab) => ({ label: tab.label, value: tab.value, slot: tab.value }))
  })

  const activeTab = ref<HotelDetailsTab>('overview')

  watch(tabs, (value) => {
    if (!value.some((tab) => tab.value === activeTab.value)) {
      activeTab.value = 'overview'
    }
  })

  function bookableOffers() {
    return (hotel.value?.offers ?? []).filter((offer) => offer.tripItemToken)
  }

  function offersForRoom(roomId: string): HotelOffer[] {
    return bookableOffers().filter((offer) => offer.roomRates.some((rate) => rate.roomId === roomId))
  }

  function unmatchedOffers(): HotelOffer[] {
    const roomIds = new Set((hotel.value?.rooms ?? []).map((room) => room.roomId))
    return bookableOffers().filter((offer) => !offer.roomRates.some((rate) => roomIds.has(rate.roomId)))
  }

  function bookUrl(offer: HotelOffer, roomId?: string) {
    return {
      path: '/book',
      query: {
        hotel: hotelId.value,
        token: offer.tripItemToken ?? '',
        ...(roomId ? { room: roomId } : {})
      }
    }
  }

  onMounted(async () => {
    await Promise.all([request.value ? null : search(), detailsQuery.refresh()])
    if (!hotel.value && !details.value) {
      navigateTo('/')
    }
  })
</script>

<template>
  <div class="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6">
    <UButton
      :to="searchStore.hotels.city ? '/hotels' : '/'"
      icon="i-lucide-arrow-left"
      color="neutral"
      variant="ghost"
      size="sm"
      class="mb-4"
      label="Back to results"
    />

    <div v-if="isLoading && !hotel && !details" class="space-y-4">
      <USkeleton class="h-64 w-full rounded-2xl" />
      <USkeleton class="h-40 w-full rounded-2xl" />
      <USkeleton class="h-40 w-full rounded-2xl" />
    </div>

    <UEmpty
      v-else-if="!hotel && !details"
      icon="i-lucide-hotel"
      title="Hotel not found"
      description="This hotel is no longer available for the selected dates. Try searching again."
      :actions="[{ label: 'Search hotels', to: '/hotels', color: 'primary' as const }]"
    />

    <template v-else>
      <header class="mb-6">
        <div class="flex min-w-0 flex-wrap items-start justify-between gap-4">
          <div class="min-w-0 flex-1">
            <h1 class="flex min-w-0 items-start gap-2 text-2xl font-bold text-highlighted sm:text-3xl">
              <HotelsChainLogo v-if="hotelChainLogo(name)" :name="name" class="mt-1 size-8 shrink-0" />
              <span class="min-w-0 break-words">{{ name }}</span>
            </h1>
            <p v-if="locationText" class="mt-1 text-sm text-muted">{{ locationText }}</p>
            <div class="mt-2 flex flex-wrap items-center gap-3">
              <HotelsStarRating v-if="starRating" :rating="starRating" class="text-sm font-medium text-highlighted" />
              <HotelsRatingBadge :score="rating" :count="reviewCount" />
              <UBadge
                v-if="details?.lodgingType"
                color="neutral"
                variant="outline"
                size="sm"
                :label="details.lodgingType"
              />
              <span v-if="hotel?.distanceKm != null" class="text-sm text-muted">
                {{ hotel.distanceKm.toFixed(1) }} km from center
              </span>
            </div>
          </div>
          <div class="w-full shrink-0 text-start sm:w-auto sm:text-end">
            <p class="text-xs text-muted">from</p>
            <p class="text-xl font-bold text-highlighted">
              {{ (cheapestOffer && hotelOfferPrice(cheapestOffer)) ?? 'Price on request' }}
            </p>
            <p class="text-xs text-muted">total stay</p>
          </div>
        </div>
      </header>

      <div v-if="gallery.length" class="mb-6 flex h-56 gap-2 sm:mb-8 sm:h-80">
        <div
          class="relative min-w-0 shrink-0 overflow-hidden rounded-xl bg-muted"
          :class="galleryPreviews.length ? 'w-full sm:w-[58%]' : 'w-full'"
        >
          <button type="button" class="block size-full cursor-pointer" @click="openGallery(0)">
            <NuxtImg :src="gallery[0]" :alt="name" class="size-full object-cover" loading="lazy" />
          </button>
          <UButton
            v-if="gallery.length > 1"
            :label="`View all ${gallery.length} photos`"
            icon="i-lucide-images"
            color="neutral"
            variant="solid"
            size="xs"
            class="absolute end-3 bottom-3 cursor-pointer shadow-md"
            @click="openGallery(0)"
          />
        </div>
        <div v-if="galleryPreviews.length" class="hidden min-w-0 flex-1 grid-cols-2 grid-rows-2 gap-2 sm:grid">
          <button
            v-for="(image, index) in galleryPreviews"
            :key="image"
            type="button"
            class="h-full min-h-0 cursor-pointer overflow-hidden rounded-xl bg-muted"
            @click="openGallery(index + 1)"
          >
            <NuxtImg
              :src="image"
              :alt="`${name} photo ${index + 2}`"
              class="size-full object-cover transition-transform duration-300 hover:scale-105"
              loading="lazy"
            />
          </button>
        </div>
      </div>

      <UCard class="min-w-0" :ui="{ body: 'p-4 sm:p-6' }">
        <UTabs
          v-model="activeTab"
          :items="tabs"
          variant="link"
          :ui="{
            root: 'min-w-0',
            list: 'w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            indicator: 'bottom-0',
            trigger: 'shrink-0 whitespace-nowrap px-2.5 sm:px-3',
            label: 'whitespace-nowrap',
            content: 'min-w-0 pt-5'
          }"
        >
          <template #overview>
            <HotelsDetailsInfo v-if="details" :details="details" />
            <div v-else-if="locationText" class="space-y-2 text-sm text-muted">
              <p>{{ name }}</p>
              <p>{{ locationText }}</p>
            </div>
          </template>

          <template #rooms>
            <div class="space-y-4">
              <UCard v-for="room in hotel?.rooms ?? []" :key="room.roomId" :ui="{ body: 'p-0' }">
                <div class="p-4 sm:p-5">
                  <div class="min-w-0 flex-1">
                    <div class="flex min-w-0 flex-wrap items-start justify-between gap-2">
                      <div class="min-w-0">
                        <h3 class="break-words font-semibold text-highlighted">{{ room.roomName }}</h3>
                        <p v-if="room.beds.length" class="mt-1 text-sm text-muted">
                          {{ room.beds.map((bed) => `${bed.count}× ${bed.bedType}`).join(', ') }}
                        </p>
                        <p v-if="room.maxOccupancy" class="text-sm text-muted">Sleeps {{ room.maxOccupancy }}</p>
                      </div>
                      <UBadge
                        v-if="room.requestedOccupancy"
                        color="neutral"
                        variant="outline"
                        size="sm"
                        :label="`Fits ${room.requestedOccupancy} guest${room.requestedOccupancy === 1 ? '' : 's'}`"
                      />
                    </div>

                    <AppReadMore v-if="room.description" :text="room.description" class="mt-2" />

                    <div v-if="room.amenities.length" class="mt-3 flex min-w-0 flex-wrap gap-1.5">
                      <UBadge
                        v-for="amenity in room.amenities.slice(0, 3)"
                        :key="amenity"
                        :icon="hotelAmenityIcon(amenity)"
                        color="neutral"
                        variant="outline"
                        size="sm"
                        :label="amenity"
                        class="max-w-full min-w-0 bg-white"
                        :ui="{ leadingIcon: 'shrink-0 text-primary' }"
                      />
                    </div>

                    <div v-if="offersForRoom(room.roomId).length" class="mt-4 space-y-2">
                      <div
                        v-for="offer in offersForRoom(room.roomId)"
                        :key="offer.offerId"
                        class="flex flex-col gap-3 rounded-xl border border-default bg-white px-3 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4"
                      >
                        <div class="min-w-0">
                          <p class="break-words text-sm font-medium text-highlighted">
                            {{ offer.boardName ?? offer.boardType ?? 'Room only' }}
                          </p>
                          <div class="mt-0.5 flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted">
                            <span v-if="offer.isRefundable">Free cancellation</span>
                            <span v-if="offer.paymentTypes.length" class="break-words">
                              {{ offer.paymentTypes.map(hotelPaymentTypeLabel).join(', ') }}
                            </span>
                          </div>
                        </div>
                        <div class="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end">
                          <div class="min-w-0 text-end">
                            <p class="break-words text-base font-semibold text-highlighted">
                              {{ hotelOfferPrice(offer) ?? 'Price on request' }}
                            </p>
                            <p class="text-xs text-muted">total stay</p>
                          </div>
                          <UButton
                            label="Book"
                            color="primary"
                            size="sm"
                            class="shrink-0"
                            :to="bookUrl(offer, room.roomId)"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </UCard>

              <section v-if="unmatchedOffers().length">
                <h3 class="mb-3 text-base font-semibold text-highlighted">Other rates</h3>
                <div class="space-y-2">
                  <div
                    v-for="offer in unmatchedOffers()"
                    :key="offer.offerId"
                    class="flex flex-col gap-3 rounded-xl border border-default bg-white px-3 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4"
                  >
                    <div class="min-w-0">
                      <p class="break-words text-sm font-medium text-highlighted">
                        {{ offer.boardName ?? offer.boardType ?? 'Room only' }}
                      </p>
                      <p class="mt-0.5 break-words text-xs text-muted">
                        <template v-if="offer.isRefundable">Free cancellation</template>
                        <template v-else-if="offer.isRefundable === false">Non-refundable</template>
                        <template v-for="rate in offer.roomRates" :key="rate.roomId"> · {{ rate.roomName }} </template>
                      </p>
                    </div>
                    <div class="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end">
                      <div class="min-w-0 text-end">
                        <p class="break-words text-base font-semibold text-highlighted">
                          {{ hotelOfferPrice(offer) ?? 'Price on request' }}
                        </p>
                        <p class="text-xs text-muted">total stay</p>
                      </div>
                      <UButton label="Book" color="primary" size="sm" class="shrink-0" :to="bookUrl(offer)" />
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </template>

          <template #amenities>
            <HotelsDetailsAmenities v-if="details" :details="details" />
          </template>

          <template #location>
            <HotelsDetailsLocation v-if="details" :details="details" />
          </template>

          <template #reviews>
            <HotelsDetailsReviews v-if="reviews" :reviews="reviews" :rating="rating" :review-count="reviewCount" />
          </template>

          <template #policies>
            <HotelsDetailsPolicies v-if="details" :policies="details.policies" />
          </template>
        </UTabs>
      </UCard>

      <UModal v-model:open="galleryOpen" :ui="{ content: 'max-w-4xl' }">
        <template #content>
          <UCarousel
            :key="activeImage"
            :items="gallery"
            :start-index="activeImage"
            arrows
            dots
            loop
            :ui="{
              root: 'bg-muted',
              viewport: 'max-h-[75dvh]',
              item: 'flex items-center justify-center p-4',
              prev: 'start-3 sm:start-3',
              next: 'end-3 sm:end-3',
              dots: 'bottom-3',
              dot: 'size-2'
            }"
          >
            <template #default="{ item }">
              <NuxtImg :src="item" :alt="`${name} photo`" class="max-h-[65dvh] max-w-full rounded-lg object-contain" />
            </template>
          </UCarousel>
        </template>
      </UModal>
    </template>
  </div>
</template>
