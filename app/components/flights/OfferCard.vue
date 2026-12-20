<script setup lang="ts">
  import { first, last, sift } from 'radashi'

  const props = withDefaults(defineProps<{ offer: FlightOffer; selectable?: boolean }>(), { selectable: false })

  const emit = defineEmits<{
    select: [fare: FlightFare]
  }>()

  const searchStore = useSearchStore()

  function farePrice(option: FlightFare | null) {
    return flightMoneyLabel(flightMoneyForPassengers(option?.totalPrice, flightPassengers(searchStore.guests)))
  }

  const fare = computed<FlightFare | null>(() => cheapestFare(props.offer))
  const price = computed(() => farePrice(fare.value))
  const bookableCount = computed(() => bookableFares(props.offer).length)

  const legs = computed<FlightLeg[]>(() => sift([props.offer.outbound, props.offer.inbound]))

  const route = computed(() => `${props.offer.origin?.code ?? ''} → ${props.offer.destination?.code ?? ''}`)
  const primaryAirline = computed(() => offerAirlines(props.offer)[0] ?? null)
  const legCarriers = computed(() => legs.value.map((leg) => legAirlines(leg)))

  const tripDates = computed(() => {
    const departure = first(legs.value)?.departureDatetime
    const arrival = last(legs.value)?.arrivalDatetime
    if (!departure || !arrival) {
      return ''
    }
    return `${formatFlightDay(departure)} – ${formatFlightDay(arrival)}`
  })

  const badges = computed(() =>
    sift([
      fare.value?.isRefundable ? 'Refundable' : null,
      fare.value?.checkedBagIncluded ? 'Checked bag included' : null
    ])
  )

  const checkoutStore = useCheckoutStore()

  const bookTo = '/book?type=flight'

  function onBook() {
    checkoutStore.offer = props.offer
    checkoutStore.picks = []
  }
</script>

<template>
  <UCard as="article" :ui="{ root: 'rounded-xl bg-white', body: 'p-4 sm:p-4' }">
    <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
          <FlightsAirlineLogo
            v-if="primaryAirline"
            :code="primaryAirline.code"
            :name="primaryAirline.name"
            variant="lockup"
            class="h-7 w-28"
          />
          <h3 class="text-lg font-semibold text-highlighted">{{ route }}</h3>
          <p v-if="tripDates" class="text-sm text-muted">{{ tripDates }}</p>
        </div>
        <p class="mt-0.5 text-xs text-muted">
          {{ formatFlightDuration(offer.totalDurationMinutes) }}
          <template v-if="offer.outbound?.stops != null">
            · {{ flightStopsLabel(offer.outbound.stops) }}{{ legs.length > 1 ? ' each way' : '' }}</template
          >
        </p>

        <div class="mt-4 space-y-4">
          <div
            v-for="(leg, index) in legs"
            :key="leg.sliceId ?? index"
            class="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4"
          >
            <UBadge
              v-if="legs.length > 1"
              color="neutral"
              variant="outline"
              size="sm"
              :label="index === 0 ? 'Outbound' : 'Return'"
              class="shrink-0"
            />

            <div class="flex min-w-0 flex-1 items-center gap-3">
              <div class="w-20 shrink-0 text-center">
                <p class="text-sm font-semibold text-highlighted">{{ formatFlightTime(leg.departureDatetime) }}</p>
                <p class="text-xs text-muted">{{ leg.origin }}</p>
              </div>
              <div class="flex min-w-0 flex-1 flex-col items-center gap-1">
                <span class="text-xs whitespace-nowrap text-muted">{{
                  formatFlightDuration(leg.durationMinutes)
                }}</span>
                <div class="relative h-px w-full bg-accented">
                  <UIcon
                    name="i-lucide-plane"
                    class="absolute top-1/2 left-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 text-primary"
                  />
                </div>
                <span class="text-xs whitespace-nowrap text-muted">{{ flightStopsLabel(leg.stops) }}</span>
              </div>
              <div class="w-20 shrink-0 text-center">
                <p class="text-sm font-semibold text-highlighted">{{ formatFlightTime(leg.arrivalDatetime) }}</p>
                <p class="text-xs text-muted">{{ leg.destination }}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-4 space-y-1.5 text-xs text-muted">
          <div v-for="(leg, index) in legs" :key="`airline-${index}`" class="flex min-w-0 items-center gap-1.5">
            <FlightsAirlineLogo
              v-for="airline in legCarriers[index]"
              :key="airline.code"
              :code="airline.code"
              :name="airline.name"
              class="size-4"
            />
            <p class="truncate">
              <template v-if="flightAirlines(leg)">{{ flightAirlines(leg) }}</template>
              <template v-if="flightFlightNumbers(leg)"> · {{ flightFlightNumbers(leg) }}</template>
              <template v-if="flightAircraft(leg)"> · {{ flightAircraft(leg) }}</template>
            </p>
          </div>
        </div>

        <div v-if="badges.length" class="mt-3 flex flex-wrap gap-1.5">
          <UBadge v-for="badge in badges" :key="badge" color="neutral" variant="outline" size="sm" :label="badge" />
        </div>
      </div>

      <div v-if="selectable" class="flex w-full shrink-0 flex-col gap-2 lg:w-72">
        <div
          v-for="(option, index) in bookableFares(offer)"
          :key="option.tripItemToken ?? option.brandName ?? index"
          class="flex items-center justify-between gap-3 rounded-xl border border-default bg-white px-3 py-2"
        >
          <div class="flex min-w-0 flex-col items-start gap-1">
            <UBadge
              :label="flightBrandLabel(option.brandName) ?? 'Fare'"
              color="neutral"
              variant="outline"
              size="sm"
              class="max-w-full bg-white"
            />
            <p class="text-xs text-muted">{{ farePrice(option) ?? 'Price unavailable' }}</p>
          </div>
          <UButton
            v-if="option.tripItemToken"
            label="Select"
            size="xs"
            color="primary"
            variant="soft"
            class="shrink-0 cursor-pointer"
            @click="emit('select', option)"
          />
        </div>
        <p v-if="!bookableCount" class="text-sm text-muted">No bookable fares</p>
      </div>

      <div v-else class="flex shrink-0 flex-col items-start gap-2 lg:items-end">
        <p v-if="price" class="text-2xl font-bold text-highlighted">{{ price }}</p>
        <p v-else class="text-sm text-muted">Price unavailable</p>
        <p v-if="bookableCount > 1" class="text-xs text-muted">
          {{ pluralize(bookableCount, 'fare option', 'fare options') }}
        </p>

        <ULink v-if="bookableCount" :to="bookTo" class="mt-1" @click="onBook">
          <UButton label="Select" icon="i-lucide-arrow-right" color="primary" />
        </ULink>
        <UBadge v-else color="warning" variant="subtle" size="sm" label="No bookable fares" />
      </div>
    </div>
  </UCard>
</template>
