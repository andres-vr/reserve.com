<script setup lang="ts">
  import { mapify, max, min, sift, sort, unique } from 'radashi'

  type LegSelection = { token: string; price: string | null; priceMoney: FlightMoney | null; fare: FlightFare }

  const searchStore = useSearchStore()
  const filtersStore = useFiltersStore()
  const checkoutStore = useCheckoutStore()
  const { request, legs, query, search, legResult } = useFlightSearch()

  const currentLegIndex = ref(0)
  const legSelections = ref<Record<number, LegSelection>>({})
  const filters = computed({
    get: () => filtersStore.flights.filters,
    set: (value) => {
      filtersStore.flights.filters = value
    }
  })
  const selectedAirlines = computed({
    get: () => filtersStore.flights.airlines,
    set: (value) => {
      filtersStore.flights.airlines = value
    }
  })

  function resetFlightFilters() {
    filters.value = { ...ANY_PRICE }
    selectedAirlines.value = []
  }

  const passengers = computed(() => flightPassengers(searchStore.guests))
  const isMulticity = computed(() => request.value?.trip === 'multicity')
  const isMultiLeg = computed(() => legs.value.length > 1)
  const isLoading = computed(() => query.isLoading.value)
  const filtersLoading = computed(() => query.isLoading.value || (!query.data.value && !query.error.value))

  function legOffers(index: number): FlightOffer[] {
    const leg = legs.value[index]
    if (!leg) {
      return []
    }
    return legResult(leg)?.offers ?? []
  }

  const offers = computed(() => legOffers(0))
  const currentLegOffers = computed(() => legOffers(currentLegIndex.value))

  const noMatches = computed(() => {
    const leg = legs.value[currentLegIndex.value]
    if (!leg) {
      return false
    }
    return legResult(leg)?.offers.length === 0
  })

  const availableAirlines = computed(() => {
    const airlines = mapify(
      currentLegOffers.value.flatMap(offerAirlines),
      (airline) => airline.code,
      (airline) => airline.name
    )
    return [...airlines].map(([code, name]) => ({ code, name }))
  })

  const priceBounds = computed(() => {
    const prices = sift(currentLegOffers.value.map((offer) => offerPrice(offer, passengers.value)))
    const lowest = min(prices)
    const highest = max(prices)
    if (lowest == null || highest == null) {
      return null
    }
    const floor = Math.floor(lowest)
    return { min: floor, max: Math.max(Math.ceil(highest), floor + 10) }
  })

  function boundsFor(pick: (offer: FlightOffer) => number | null) {
    const values = sift(currentLegOffers.value.map(pick))
    const lowest = min(values)
    const highest = max(values)
    if (lowest == null || highest == null) {
      return null
    }
    return { min: lowest, max: highest }
  }

  const timeBounds = computed(() => ({
    departure: boundsFor(offerDepartureMinutes),
    arrival: boundsFor(offerArrivalMinutes)
  }))

  const stopOptions = computed(() => {
    const stops = sift(currentLegOffers.value.map((offer) => offer.outbound?.stops))
    if (filters.value.maxStops !== undefined) {
      stops.push(filters.value.maxStops)
    }
    return sort(unique(stops)).map((value) => ({
      label: value === 0 ? 'Nonstop' : `Up to ${pluralize(value, 'stop', 'stops')}`,
      value
    }))
  })

  function inRange(value: number | null, min: number | undefined, max: number | undefined): boolean {
    if (min === undefined && max === undefined) {
      return true
    }
    return value !== null && (min === undefined || min <= value) && (max === undefined || value <= max)
  }

  function offerVisible(offer: FlightOffer) {
    const active = filters.value
    const stops = offer.outbound?.stops

    return (
      offerHasCabin(offer, searchStore.flights.cabinClass) &&
      (!selectedAirlines.value.length ||
        offerAirlineCodes(offer).some((code) => selectedAirlines.value.includes(code))) &&
      priceMatchesFilter(offerPrice(offer, passengers.value), active) &&
      inRange(offerDepartureMinutes(offer), active.departureMin, active.departureMax) &&
      inRange(offerArrivalMinutes(offer), active.arrivalMin, active.arrivalMax) &&
      (active.maxStops === undefined || (stops != null && stops <= active.maxStops))
    )
  }

  const filteredOffers = computed(() => offers.value.filter(offerVisible))
  const filteredCurrentLegOffers = computed(() => currentLegOffers.value.filter(offerVisible))

  watch(currentLegIndex, () => {
    resetFlightFilters()
  })

  watch(availableAirlines, (airlines) => {
    const codes = new Set(airlines.map((airline) => airline.code))
    selectedAirlines.value = selectedAirlines.value.filter((code) => codes.has(code))
  })

  function locationLabel(code: string) {
    return `${flightLocationFromCode(code)?.name ?? code} (${code})`
  }

  const routeLabel = computed(() => {
    const [first] = legs.value
    if (!first) {
      return ''
    }
    if (isMulticity.value) {
      return legs.value.map((leg) => `${leg.origin}→${leg.destination}`).join(' · ')
    }
    return `${locationLabel(first.origin)} → ${locationLabel(first.destination)}`
  })

  const title = computed(() => (!routeLabel.value ? 'Flights' : `Flights ${routeLabel.value}`))

  const allLegsSelected = computed(
    () => isMultiLeg.value && legs.value.every((_, index) => !!legSelections.value[index])
  )

  function legLabel(leg: FlightSearchLeg) {
    return `${leg.origin} → ${leg.destination} · ${formatFlightDay(leg.departureDate)}`
  }

  function legStatus(index: number): 'done' | 'current' | 'pending' {
    if (index === currentLegIndex.value) {
      return 'current'
    }
    if (legSelections.value[index]) {
      return 'done'
    }
    if (index < currentLegIndex.value) {
      return 'current'
    }
    return 'pending'
  }

  function keepSelectionsBefore(index: number) {
    legSelections.value = Object.fromEntries(
      Object.entries(legSelections.value).filter(([legIndex]) => Number(legIndex) < index)
    )
  }

  function selectLegFare(legIndex: number, fare: FlightFare) {
    if (!fare.tripItemToken) {
      return
    }
    const priceMoney = flightMoneyForPassengers(fare.totalPrice, passengers.value)
    keepSelectionsBefore(legIndex)
    legSelections.value[legIndex] = { token: fare.tripItemToken, price: flightMoneyLabel(priceMoney), priceMoney, fare }
    currentLegIndex.value = Math.min(legIndex + 1, legs.value.length - 1)
  }

  function changeLeg(index: number) {
    keepSelectionsBefore(index)
    currentLegIndex.value = index
  }

  function selectedFareLabel(index: number) {
    const selection = legSelections.value[index]
    if (!selection) {
      return ''
    }
    return `${flightBrandLabel(selection.fare.brandName) ?? 'Fare'} · ${selection.price ?? ''}`
  }

  function continueToBooking() {
    checkoutStore.offer = null
    checkoutStore.picks = legs.value.map((leg, index) => ({
      token: legSelections.value[index]?.token ?? '',
      label: legLabel(leg),
      price: legSelections.value[index]?.price ?? null,
      priceMoney: legSelections.value[index]?.priceMoney ?? null,
      brand: flightBrandLabel(legSelections.value[index]?.fare.brandName)
    }))
    navigateTo('/book?type=flight')
  }

  onMounted(() => {
    if (request.value) {
      return
    }
    const next = flightSearchRequest(searchStore.$state)
    if (!next) {
      navigateTo('/')
      return
    }
    void search(next)
  })

  watch(request, () => {
    currentLegIndex.value = 0
    legSelections.value = {}
    resetFlightFilters()
    checkoutStore.$reset()
  })

  useSeoMeta({
    title: computed(() => (!routeLabel.value ? 'Flights · reserve.com' : `${routeLabel.value} · reserve.com`))
  })
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="min-w-0">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight text-highlighted">
            <UIcon name="i-lucide-plane" class="size-6 text-primary" />
            {{ title }}
          </h1>
          <p class="mt-1 text-sm text-muted">
            <template v-if="!isMulticity && searchStore.dates.start">
              {{ formatFlightDay(searchStore.dates.start)
              }}<template v-if="searchStore.dates.end"> – {{ formatFlightDay(searchStore.dates.end) }}</template>
              <template v-if="!searchStore.dates.end"> · One way</template>
            </template>
            · {{ pluralize(passengers, 'passenger', 'passengers') }}
          </p>
        </div>

        <ULink to="/" class="text-sm font-medium text-primary"> Modify search </ULink>
      </div>

      <SearchBox />
    </div>

    <div class="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start">
      <div class="hidden w-72 shrink-0 lg:block">
        <div class="sticky top-20">
          <FlightsFiltersSidebar
            v-model="filters"
            v-model:selected="selectedAirlines"
            :airlines="availableAirlines"
            :loading="filtersLoading"
            :price-bounds="priceBounds"
            :departure-bounds="timeBounds.departure"
            :arrival-bounds="timeBounds.arrival"
            :stop-options="stopOptions"
          />
        </div>
      </div>

      <div class="min-w-0 flex-1">
        <USlideover title="Filters" side="left">
          <UButton
            label="Filters"
            icon="i-lucide-sliders-horizontal"
            color="neutral"
            variant="outline"
            class="mb-4 lg:hidden"
          />

          <template #body>
            <FlightsFiltersSidebar
              v-model="filters"
              v-model:selected="selectedAirlines"
              :airlines="availableAirlines"
              :loading="filtersLoading"
              :price-bounds="priceBounds"
              :departure-bounds="timeBounds.departure"
              :arrival-bounds="timeBounds.arrival"
              :stop-options="stopOptions"
            />
          </template>
        </USlideover>

        <template v-if="isMultiLeg">
          <ol class="mb-6 flex flex-wrap items-center gap-2">
            <li v-for="(_, index) in legs" :key="index" class="flex items-center gap-2">
              <UBadge
                :color="
                  legStatus(index) === 'done' ? 'success' : legStatus(index) === 'current' ? 'primary' : 'neutral'
                "
                :variant="legStatus(index) === 'pending' ? 'outline' : 'subtle'"
                size="sm"
                :label="`Leg ${index + 1}`"
              />
              <UIcon v-if="index < legs.length - 1" name="i-lucide-chevron-right" class="size-4 text-muted" />
            </li>
          </ol>

          <div class="flex flex-col gap-8">
            <section
              v-for="(leg, index) in legs"
              :key="index"
              class="flex flex-col gap-4"
              :class="{ 'opacity-60': legStatus(index) === 'pending' }"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h2 class="flex items-center gap-2 text-lg font-semibold text-highlighted">
                  <UBadge color="primary" variant="subtle" size="sm" :label="`Leg ${index + 1}`" />
                  {{ legLabel(leg) }}
                  <span v-if="legResult(leg)" class="text-sm font-normal text-muted">
                    · {{ pluralize(legOffers(index).length, 'flight', 'flights') }}
                  </span>
                </h2>
                <div class="flex items-center gap-2">
                  <UBadge
                    v-if="legSelections[index]"
                    color="success"
                    variant="subtle"
                    size="sm"
                    icon="i-lucide-check"
                    :label="selectedFareLabel(index)"
                  />
                  <UButton
                    v-if="legSelections[index] && index !== currentLegIndex"
                    label="Change"
                    icon="i-lucide-pencil"
                    color="neutral"
                    variant="outline"
                    size="xs"
                    class="cursor-pointer"
                    @click="changeLeg(index)"
                  />
                </div>
              </div>

              <template v-if="legStatus(index) !== 'pending'">
                <div v-if="index === currentLegIndex && isLoading" class="flex flex-col gap-4">
                  <USkeleton v-for="n in 3" :key="n" class="h-48 rounded-2xl" />
                </div>

                <template v-else-if="index === currentLegIndex">
                  <FlightsOfferCard
                    v-for="offer in filteredCurrentLegOffers"
                    :key="offer.offerId"
                    :offer="offer"
                    selectable
                    @select="(fare: FlightFare) => selectLegFare(index, fare)"
                  />
                  <UEmpty
                    v-if="!filteredCurrentLegOffers.length"
                    icon="i-lucide-plane"
                    :title="noMatches ? 'No flights for this leg' : 'Flight search unavailable'"
                    description="Try different dates for this leg in the search above."
                  />
                </template>

                <div
                  v-else-if="legSelections[index]"
                  class="flex items-center justify-between gap-3 rounded-2xl border border-default bg-white px-4 py-3"
                >
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium text-highlighted">{{ selectedFareLabel(index) }}</p>
                  </div>
                  <p class="shrink-0 text-sm font-semibold text-highlighted">
                    {{ legSelections[index]?.price ?? '—' }}
                  </p>
                </div>
              </template>

              <div v-else class="rounded-2xl border border-dashed border-default p-6 text-center text-sm text-muted">
                Complete the previous legs to search this flight
              </div>
            </section>
          </div>

          <div v-if="allLegsSelected" class="sticky bottom-4 z-10 mt-8 flex justify-center">
            <UButton
              label="Continue to booking"
              icon="i-lucide-arrow-right"
              color="primary"
              size="lg"
              class="shadow-lg"
              @click="continueToBooking"
            />
          </div>
        </template>

        <template v-else>
          <div v-if="isLoading" class="flex flex-col gap-4">
            <USkeleton v-for="n in 4" :key="n" class="h-48 rounded-2xl" />
          </div>

          <div v-else-if="offers.length" class="flex flex-col gap-4">
            <p class="text-sm text-muted">{{ pluralize(filteredOffers.length, 'flight', 'flights') }} shown</p>
            <FlightsOfferCard v-for="offer in filteredOffers" :key="offer.offerId" :offer="offer" />
            <UEmpty
              v-if="!filteredOffers.length"
              icon="i-lucide-plane"
              title="No flights match these filters"
              description="Clear the filters or adjust the price and time ranges."
              :actions="[
                {
                  label: 'Clear filters',
                  color: 'primary',
                  onClick: () => resetFlightFilters()
                }
              ]"
            />
          </div>

          <UEmpty
            v-else
            icon="i-lucide-plane"
            :title="noMatches ? 'No flights found' : 'Flight search unavailable'"
            :description="
              noMatches
                ? 'Try different dates, another route, or fewer passengers.'
                : 'Something went wrong while searching for flights. Please try again.'
            "
            :actions="[{ label: 'New search', to: '/', color: 'primary' }]"
          />
        </template>
      </div>
    </div>
  </div>
</template>
