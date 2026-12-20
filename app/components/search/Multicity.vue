<script setup lang="ts">
  import { parseDate } from '@internationalized/date'
  import { last } from 'radashi'

  const searchStore = useSearchStore()

  const MAX_LEGS = 6

  function addLeg() {
    if (searchStore.flights.legs.length >= MAX_LEGS) {
      return
    }
    searchStore.flights.legs.push({
      origin: last(searchStore.flights.legs)?.destination ?? null,
      destination: null,
      departureDate: null
    })
  }

  function removeLeg(index: number) {
    if (searchStore.flights.legs.length <= 2) {
      return
    }
    searchStore.flights.legs.splice(index, 1)
  }

  function legMinDate(index: number): string | null {
    const previous = searchStore.flights.legs[index - 1]?.departureDate
    return previous ? parseDate(previous).add({ days: 1 }).toString() : null
  }

  function legMaxDate(index: number): string | null {
    const next = searchStore.flights.legs[index + 1]?.departureDate
    return next ? parseDate(next).subtract({ days: 1 }).toString() : null
  }

  function legDateInvalid(index: number): boolean {
    const date = searchStore.flights.legs[index]?.departureDate
    if (date == null) {
      return false
    }
    const previous = legMinDate(index)
    const next = legMaxDate(index)
    if (previous != null && date < previous) {
      return true
    }
    return next != null && date > next
  }

  watch(
    () => searchStore.flights.legs.map((leg) => leg.destination?.code ?? null),
    (codes, previous) => {
      codes.forEach((code, index) => {
        const next = searchStore.flights.legs[index + 1]
        const destination = code ? flightLocationFromCode(code) : null
        if (!next || !destination) {
          return
        }
        if (previous?.[index] !== code || next.origin?.code !== destination.code) {
          next.origin = destination
        }
      })
    }
  )
</script>

<template>
  <div class="flex flex-col gap-2">
    <div
      v-for="(leg, index) in searchStore.flights.legs"
      :key="index"
      class="flex flex-col gap-1 rounded-xl border border-default p-2 sm:flex-row sm:items-center"
    >
      <SearchAirportSelect
        v-model="leg.origin"
        icon="i-lucide-plane-takeoff"
        placeholder="From"
        class="min-w-0 flex-1"
      />
      <SearchAirportSelect
        v-model="leg.destination"
        icon="i-lucide-plane-landing"
        placeholder="To"
        class="min-w-0 flex-1"
      />
      <SearchLegDateSelect
        v-model="leg.departureDate"
        :min-date="legMinDate(index)"
        :max-date="legMaxDate(index)"
        :invalid="legDateInvalid(index)"
        class="min-w-0 flex-1"
      />
      <UButton
        v-if="searchStore.flights.legs.length > 2"
        icon="i-lucide-trash-2"
        color="neutral"
        variant="ghost"
        size="sm"
        square
        class="shrink-0 cursor-pointer self-end sm:self-center"
        aria-label="Remove flight"
        @click="removeLeg(index)"
      />
    </div>

    <UButton
      v-if="searchStore.flights.legs.length < MAX_LEGS"
      label="Add flight"
      icon="i-lucide-plus"
      color="neutral"
      variant="outline"
      size="sm"
      class="w-fit cursor-pointer"
      @click="addLeg"
    />
  </div>
</template>
