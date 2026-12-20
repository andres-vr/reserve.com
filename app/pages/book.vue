<script setup lang="ts">
  import { sift, sum } from 'radashi'

  const TRIP_LABELS: Record<SearchTripType, string> = {
    oneway: 'One way',
    roundtrip: 'Round trip',
    multicity: 'Multi-city'
  }

  const route = useRoute()
  const searchStore = useSearchStore()
  const checkoutStore = useCheckoutStore()
  const { query: hotelQuery, request: hotelRequest, search: searchHotels, stayLabel, hotelById } = useHotelSearch()

  const isFlight = computed(() => route.query.type === 'flight')
  const hotelId = computed(() => String(route.query.hotel ?? ''))
  const hotelToken = computed(() => String(route.query.token ?? ''))
  const roomId = computed(() => String(route.query.room ?? ''))
  const travelerCount = computed(() => searchStore.guests.adults + searchStore.guests.childrenAges.length)

  const hotel = computed(() => hotelById(hotelId.value))
  const hotelOffer = computed(
    () => hotel.value?.offers.find((offer) => offer.tripItemToken === hotelToken.value) ?? null
  )
  const room = computed(() => hotel.value?.rooms.find((item) => item.roomId === roomId.value) ?? null)
  const hotelImage = computed(() => hotel.value?.mainPhoto ?? hotel.value?.thumbnail ?? null)

  const fareOptions = computed(() => (checkoutStore.offer ? bookableFares(checkoutStore.offer) : []))
  const needsFarePick = computed(
    () => isFlight.value && !!checkoutStore.offer && !checkoutStore.picks.length && fareOptions.value.length > 0
  )

  const flightRouteLabel = computed(() => {
    const first = checkoutStore.picks[0]?.label.split(' · ')[0]
    if (first) {
      return first
    }
    const { origin, destination } = searchStore.flights
    const searchRoute = sift([origin?.code, destination?.code]).join(' → ')
    return searchRoute || 'Flight'
  })

  const flightTripLabel = computed(() => TRIP_LABELS[searchStore.flights.trip])
  const flightPassengersLabel = computed(() => pluralize(travelerCount.value, 'passenger', 'passengers'))

  const flightDatesLabel = computed(() => {
    const { start, end } = searchStore.dates
    if (!start) {
      return ''
    }
    if (!end) {
      return `${formatFlightDay(start)} · One way`
    }
    return `${formatFlightDay(start)} – ${formatFlightDay(end)}`
  })

  const picksTotalLabel = computed(() => {
    const amounts = sift(checkoutStore.picks.map((pick) => flightMoneyValue(pick.priceMoney)))
    if (!amounts.length || checkoutStore.picks.length !== amounts.length) {
      return null
    }
    return formatUsd(sum(amounts))
  })

  const detailsTotalLabel = computed(() => {
    if (isFlight.value) {
      return picksTotalLabel.value ?? '—'
    }
    if (!hotelOffer.value) {
      return '—'
    }
    return hotelOfferPrice(hotelOffer.value) ?? '—'
  })

  function farePrice(fare: FlightFare) {
    return flightMoneyForPassengers(fare.totalPrice, travelerCount.value)
  }

  watchEffect(() => {
    const { adults } = searchStore.guests
    if (travelerCount.value !== checkoutStore.travelers.length) {
      checkoutStore.travelers = Array.from({ length: travelerCount.value }, (_, index) => ({
        travelerType: index < adults ? 'adult' : 'child',
        firstName: '',
        lastName: '',
        dateOfBirth: ''
      }))
    }
  })

  function onFareSelect(fare: FlightFare) {
    const offer = checkoutStore.offer
    if (!offer || !fare.tripItemToken) {
      return
    }
    const first = offer.outbound?.departureDatetime
    const last = (offer.inbound ?? offer.outbound)?.arrivalDatetime
    const dates = first && last ? `${formatFlightDay(first)} – ${formatFlightDay(last)}` : ''
    const priceMoney = farePrice(fare)
    checkoutStore.picks = [
      {
        token: fare.tripItemToken,
        label: sift([`${offer.origin?.code ?? ''} → ${offer.destination?.code ?? ''}`, dates]).join(' · '),
        price: flightMoneyLabel(priceMoney),
        priceMoney,
        brand: flightBrandLabel(fare.brandName)
      }
    ]
  }

  async function loadHotel() {
    if (!hotelRequest.value) {
      await searchHotels()
    }
    if (!hotelOffer.value) {
      navigateTo('/')
    }
  }

  onMounted(async () => {
    if (!isFlight.value) {
      await loadHotel()
      return
    }
    if (!checkoutStore.picks.length && !needsFarePick.value) {
      navigateTo('/')
    }
  })

  useSeoMeta({ title: 'Complete your booking · reserve.com' })
</script>

<template>
  <div class="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-highlighted">Complete your booking</h1>
      <p v-if="stayLabel && !isFlight" class="mt-1 text-sm text-muted">{{ stayLabel }}</p>
    </div>

    <div v-if="!isFlight && hotelQuery.isLoading.value && !hotel" class="space-y-4">
      <USkeleton class="h-40 w-full rounded-2xl" />
      <USkeleton class="h-64 w-full rounded-2xl" />
    </div>

    <UEmpty
      v-else-if="!isFlight && (!hotel || !hotelOffer)"
      icon="i-lucide-calendar-x"
      title="Rate unavailable"
      description="This rate is no longer available. Go back to the hotel and pick another offer."
      :actions="[{ label: 'Back to hotels', to: '/hotels', color: 'primary' as const }]"
    />

    <div v-else class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="space-y-6">
        <UCard v-if="!isFlight && hotel && hotelOffer">
          <div class="flex items-start gap-4">
            <NuxtImg
              v-if="hotelImage"
              :src="hotelImage"
              :alt="hotel.name"
              class="h-20 w-28 shrink-0 rounded-xl object-cover"
            />
            <div class="min-w-0 flex-1">
              <h2 class="truncate font-semibold text-highlighted">{{ hotel.name }}</h2>
              <p class="mt-0.5 text-sm text-muted">
                {{ sift([hotel.address, hotel.city, hotelCountryName(hotel)]).join(', ') }}
              </p>
              <p v-if="room" class="mt-1 text-sm font-medium text-highlighted">{{ room.roomName }}</p>
            </div>
          </div>
          <div class="mt-4 flex flex-wrap gap-2">
            <UBadge
              color="neutral"
              variant="outline"
              size="sm"
              :label="hotelOffer.boardName ?? hotelOffer.boardType ?? 'Room only'"
            />
            <UBadge
              v-if="hotelOffer.isRefundable"
              color="success"
              variant="subtle"
              size="sm"
              label="Free cancellation"
            />
            <UBadge v-else color="warning" variant="subtle" size="sm" label="Non-refundable" />
            <UBadge
              v-for="type in hotelOffer.paymentTypes"
              :key="type"
              color="neutral"
              variant="outline"
              size="sm"
              :label="hotelPaymentTypeLabel(type)"
            />
          </div>
        </UCard>

        <template v-else-if="isFlight">
          <UCard v-if="needsFarePick && checkoutStore.offer">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <h2 class="text-xl font-bold text-highlighted">{{ flightRouteLabel }}</h2>
                <p class="mt-0.5 text-sm text-muted">
                  {{ flightTripLabel }} · {{ flightPassengersLabel
                  }}<template v-if="flightDatesLabel"> · {{ flightDatesLabel }}</template>
                </p>
              </div>
              <FlightsAirlineLogo
                v-for="airline in offerAirlines(checkoutStore.offer)"
                :key="airline.code"
                :code="airline.code"
                :name="airline.name"
                variant="lockup"
                class="h-7 w-28"
              />
            </div>

            <div class="mt-5 space-y-3">
              <div
                v-for="option in fareOptions"
                :key="option.tripItemToken ?? option.brandName ?? 'fare'"
                class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-default bg-white px-4 py-3"
              >
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <UBadge
                      :label="flightBrandLabel(option.brandName) ?? 'Fare'"
                      color="neutral"
                      variant="outline"
                      size="sm"
                      class="bg-white"
                    />
                    <UBadge
                      v-if="cheapestFare(checkoutStore.offer) === option"
                      color="primary"
                      variant="subtle"
                      size="xs"
                      label="Best price"
                    />
                  </div>
                  <div class="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
                    <span v-if="option.isRefundable">Refundable</span>
                    <span v-if="option.isChangeable">Changeable</span>
                    <span v-if="(option.carryOnBaggage?.pieces ?? 0) > 0">
                      {{ pluralize(option.carryOnBaggage?.pieces ?? 0, 'carry-on', 'carry-ons') }}
                    </span>
                    <span v-if="option.checkedBagIncluded">Checked bag included</span>
                    <span v-else-if="(option.includedBaggage?.pieces ?? 0) > 0">
                      {{ pluralize(option.includedBaggage?.pieces ?? 0, 'checked bag', 'checked bags') }} included
                    </span>
                  </div>
                </div>
                <div class="flex shrink-0 items-center gap-3">
                  <div class="text-end">
                    <p class="text-base font-bold text-highlighted">
                      {{ flightMoneyLabel(farePrice(option)) ?? '—' }}
                    </p>
                    <p v-if="flightMoneyLabel(option.totalPrice)" class="text-xs text-muted">
                      {{ flightMoneyLabel(option.totalPrice) }} per person
                    </p>
                  </div>
                  <UButton
                    label="Select"
                    size="sm"
                    color="primary"
                    class="cursor-pointer"
                    :disabled="!option.tripItemToken"
                    @click="onFareSelect(option)"
                  />
                </div>
              </div>
            </div>
            <p class="mt-3 text-xs text-muted">Pick a fare, then complete the traveler details below.</p>
          </UCard>

          <UCard v-else>
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <h2 class="text-xl font-bold text-highlighted">{{ flightRouteLabel }}</h2>
                <p class="mt-0.5 text-sm text-muted">
                  {{ flightTripLabel }} · {{ flightPassengersLabel
                  }}<template v-if="flightDatesLabel"> · {{ flightDatesLabel }}</template>
                </p>
              </div>
              <p class="text-2xl font-bold text-highlighted">{{ detailsTotalLabel }}</p>
            </div>
            <ul class="mt-4 space-y-1.5">
              <li
                v-for="(pick, index) in checkoutStore.picks"
                :key="index"
                class="flex items-center justify-between gap-3 rounded-lg border border-default bg-white px-3 py-2 text-sm"
              >
                <span class="flex min-w-0 items-center gap-2 text-highlighted">
                  <span class="truncate">{{ pick.label }}</span>
                  <UBadge
                    v-if="pick.brand"
                    color="primary"
                    variant="subtle"
                    size="xs"
                    :label="pick.brand"
                    class="shrink-0"
                  />
                </span>
                <span v-if="pick.price" class="shrink-0 font-medium text-highlighted">{{ pick.price }}</span>
              </li>
            </ul>
          </UCard>
        </template>

        <UCard>
          <h2 class="mb-4 font-semibold text-highlighted">Travelers</h2>
          <div class="space-y-4">
            <div
              v-for="(traveler, index) in checkoutStore.travelers"
              :key="index"
              class="grid gap-3 rounded-xl border border-default p-4 sm:grid-cols-[140px_1fr_1fr]"
            >
              <div>
                <p class="text-sm font-medium text-highlighted">
                  {{
                    traveler.travelerType === 'adult'
                      ? `Adult ${index + 1}`
                      : `Child ${index - searchStore.guests.adults + 1}`
                  }}
                </p>
                <p class="text-xs text-muted">
                  {{
                    traveler.travelerType === 'adult'
                      ? isFlight
                        ? 'Age 12+'
                        : 'Age 18+'
                      : isFlight
                        ? 'Age 2–11'
                        : 'Age 0–17'
                  }}
                </p>
              </div>
              <UFormField :label="index === 0 ? 'First name' : undefined" name="firstName">
                <UInput v-model="traveler.firstName" placeholder="First name" class="w-full" />
              </UFormField>
              <UFormField :label="index === 0 ? 'Last name' : undefined" name="lastName">
                <UInput v-model="traveler.lastName" placeholder="Last name" class="w-full" />
              </UFormField>
              <UFormField
                v-if="traveler.travelerType !== 'adult'"
                label="Date of birth"
                name="dateOfBirth"
                class="sm:col-span-3"
              >
                <UInput v-model="traveler.dateOfBirth" type="date" class="w-full sm:max-w-56" />
              </UFormField>
            </div>
          </div>
        </UCard>

        <UCard>
          <h2 class="mb-4 font-semibold text-highlighted">Contact details</h2>
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Email" name="email" required>
              <UInput v-model="checkoutStore.contact.email" type="email" placeholder="you@example.com" class="w-full" />
            </UFormField>
            <UFormField label="Phone" name="phone" required>
              <UInput v-model="checkoutStore.contact.phone" type="tel" placeholder="+32 470 00 00 00" class="w-full" />
            </UFormField>
          </div>
        </UCard>

        <UCard>
          <h2 class="mb-1 font-semibold text-highlighted">Special requests</h2>
          <p class="mb-3 text-xs text-muted">One request per line, up to 10.</p>
          <UTextarea
            v-model="checkoutStore.requestsText"
            :rows="4"
            :placeholder="
              isFlight
                ? 'Window seat, vegetarian meal, wheelchair assistance…'
                : 'Late check-in, high floor, quiet room…'
            "
            class="w-full"
          />
        </UCard>
      </div>

      <div>
        <UCard class="lg:sticky lg:top-24">
          <h2 class="font-semibold text-highlighted">Price summary</h2>
          <dl class="mt-4 space-y-2 text-sm">
            <template v-if="!isFlight && hotelOffer">
              <div class="flex justify-between gap-3">
                <dt class="text-muted">{{ hotelOffer.boardName ?? 'Room only' }}</dt>
                <dd class="font-medium text-highlighted">{{ hotelOfferPrice(hotelOffer) ?? '—' }}</dd>
              </div>
              <div
                v-for="tax in hotelOffer.taxesBreakdown"
                :key="tax.display ?? tax.description"
                class="flex justify-between gap-3"
              >
                <dt class="text-muted">{{ tax.description ?? tax.name ?? 'Taxes & fees' }}</dt>
                <dd class="text-highlighted">{{ hotelTaxPrice(tax) }}</dd>
              </div>
            </template>
            <template v-else-if="isFlight">
              <div v-for="(pick, index) in checkoutStore.picks" :key="index" class="flex justify-between gap-3">
                <dt class="truncate text-muted">{{ pick.label }}</dt>
                <dd class="font-medium text-highlighted">{{ pick.price ?? '—' }}</dd>
              </div>
            </template>
            <USeparator class="my-3" />
            <div class="flex justify-between gap-3">
              <dt class="font-semibold text-highlighted">Total</dt>
              <dd class="font-semibold text-highlighted">{{ detailsTotalLabel }}</dd>
            </div>
          </dl>

          <UButton
            :label="isFlight ? 'Continue' : 'Continue to payment'"
            icon="i-lucide-lock"
            color="primary"
            size="lg"
            block
            class="mt-5"
            disabled
          />
          <p class="mt-3 text-center text-xs text-muted">You'll be redirected to the secure checkout page.</p>
        </UCard>
      </div>
    </div>
  </div>
</template>
