<script setup lang="ts">
  const searchStore = useSearchStore()

  const toast = useToast()

  const cityError = ref(false)
  const originError = ref(false)
  const destinationError = ref(false)
  const datesError = ref(false)

  const originPicker = ref<{ openPicker: () => void } | null>(null)
  const destinationPicker = ref<{ openPicker: () => void } | null>(null)
  const datesPicker = ref<{ openPicker: () => void } | null>(null)

  const { search: searchFlights } = useFlightSearch()
  const { search: searchHotels } = useHotelSearch()

  const tripTypeOptions: { label: string; value: SearchTripType }[] = [
    { label: 'One way', value: 'oneway' },
    { label: 'Round trip', value: 'roundtrip' },
    { label: 'Multi-city', value: 'multicity' }
  ]

  const incompleteMessages = {
    hotels: 'Please select a destination and travel dates to continue.',
    flights: 'Please select origin, destination and a departure date to continue.',
    multicity: 'Please complete every flight leg with an origin, destination and date.'
  }

  const pickingSingleFlight = computed(() => searchStore.mode === 'flights' && searchStore.flights.trip !== 'multicity')

  function openLater(picker: { openPicker: () => void } | null) {
    setTimeout(() => picker?.openPicker(), 300)
  }

  function warn(title: string, description: string, icon: string) {
    toast.add({ title, description, color: 'error', icon })
  }

  watch(
    () => searchStore.flights.origin,
    (origin) => {
      const destination = searchStore.flights.destination
      if (!origin) {
        return
      }
      originError.value = false
      destinationError.value = origin.code === destination?.code
      if (!destination && pickingSingleFlight.value) {
        openLater(destinationPicker.value)
      }
    }
  )

  watch(
    () => searchStore.flights.destination,
    (destination) => {
      destinationError.value = !!destination && destination.code === searchStore.flights.origin?.code
      if (destination && pickingSingleFlight.value) {
        openLater(datesPicker.value)
      }
    }
  )

  watch(
    () => [searchStore.dates.start, searchStore.dates.end, searchStore.mode],
    ([start, end, mode]) => {
      if (start && (mode === 'flights' || end)) {
        datesError.value = false
      }
    }
  )

  watch(
    () => searchStore.flights.trip,
    (trip) => {
      if (trip === 'multicity' && !searchStore.flights.legs.length) {
        searchStore.flights.legs = [
          {
            origin: searchStore.flights.origin,
            destination: searchStore.flights.destination,
            departureDate: searchStore.dates.start
          },
          { origin: null, destination: null, departureDate: null }
        ]
      }
    }
  )

  function selectTripType(value: SearchTripType) {
    searchStore.flights.trip = value
    if (value === 'oneway') {
      searchStore.dates.end = null
    }
  }

  function submitFlights() {
    const { origin, destination, trip } = searchStore.flights
    const request = flightSearchRequest(searchStore.$state)

    if (trip !== 'multicity' && origin && origin.code === destination?.code) {
      destinationError.value = true
      warn('Same origin and destination', 'Origin and destination must be different.', 'i-lucide-plane')
      return
    }
    if (!request && trip === 'multicity') {
      warn('Search incomplete', incompleteMessages.multicity, 'i-lucide-plane')
      return
    }
    if (!request) {
      originError.value = !origin
      destinationError.value = !destination
      datesError.value = !searchStore.dates.start || (trip === 'roundtrip' && !searchStore.dates.end)
      warn('Search incomplete', incompleteMessages.flights, 'i-lucide-plane')
      return
    }
    void searchFlights(request)
    navigateTo('/flights')
  }

  function submitHotels() {
    cityError.value = !searchStore.hotels.city
    datesError.value = !searchStore.dates.start || !searchStore.dates.end

    if (!hotelSearchRequest(searchStore.$state)) {
      warn('Search incomplete', incompleteMessages.hotels, 'i-lucide-map-pin')
      return
    }
    void searchHotels()
    navigateTo('/hotels')
  }

  function onSearch() {
    if (searchStore.mode === 'flights') {
      submitFlights()
      return
    }
    submitHotels()
  }
</script>

<template>
  <div class="flex w-full max-w-4xl flex-col items-center gap-3 sm:max-w-5xl">
    <div class="flex w-full flex-col gap-1 rounded-2xl border border-default bg-default p-1.5 shadow-lg">
      <div v-if="searchStore.mode === 'flights'" class="flex items-center gap-1 rounded-xl bg-elevated/60 p-1">
        <UButton
          v-for="option in tripTypeOptions"
          :key="option.value"
          :label="option.label"
          size="xs"
          :color="searchStore.flights.trip === option.value ? 'primary' : 'neutral'"
          :variant="searchStore.flights.trip === option.value ? 'soft' : 'ghost'"
          class="flex-1 cursor-pointer justify-center"
          @click="selectTripType(option.value)"
        />
      </div>

      <SearchMulticity
        v-if="searchStore.mode === 'flights' && searchStore.flights.trip === 'multicity'"
        class="px-1 pb-1"
      />

      <div class="flex flex-col gap-1 sm:flex-row sm:items-stretch">
        <template v-if="searchStore.mode === 'hotels'">
          <SearchCitySelect v-model="searchStore.hotels.city" :invalid="cityError" class="min-w-0 sm:flex-1" />
          <USeparator orientation="vertical" class="hidden self-stretch sm:block" />
          <SearchDateSelect v-model="searchStore.dates" :invalid="datesError" class="min-w-0 sm:flex-1" />
          <USeparator orientation="vertical" class="hidden self-stretch sm:block" />
          <SearchGuestsSelect v-model="searchStore.guests" class="min-w-0 sm:flex-1" />
        </template>

        <template v-else-if="searchStore.flights.trip !== 'multicity'">
          <SearchAirportSelect
            ref="originPicker"
            v-model="searchStore.flights.origin"
            icon="i-lucide-plane-takeoff"
            placeholder="From"
            :invalid="originError"
            class="min-w-0 sm:flex-1"
          />
          <USeparator orientation="vertical" class="hidden self-stretch sm:block" />
          <SearchAirportSelect
            ref="destinationPicker"
            v-model="searchStore.flights.destination"
            icon="i-lucide-plane-landing"
            placeholder="To"
            :invalid="destinationError"
            class="min-w-0 sm:flex-1"
          />
          <USeparator orientation="vertical" class="hidden self-stretch sm:block" />
          <SearchDateSelect
            ref="datesPicker"
            v-model="searchStore.dates"
            :invalid="datesError"
            :single="searchStore.flights.trip === 'oneway'"
            class="min-w-0 sm:flex-1"
          />
          <USeparator orientation="vertical" class="hidden self-stretch sm:block" />
          <SearchGuestsSelect
            v-model="searchStore.guests"
            v-model:cabin-class="searchStore.flights.cabinClass"
            :show-cabin="true"
            passengers-only
            class="min-w-0 sm:flex-1"
          />
        </template>

        <template v-else>
          <SearchGuestsSelect
            v-model="searchStore.guests"
            v-model:cabin-class="searchStore.flights.cabinClass"
            :show-cabin="true"
            passengers-only
            class="min-w-0 sm:flex-1"
          />
        </template>

        <UButton
          icon="i-lucide-search"
          label="Search"
          color="primary"
          class="h-11 w-full cursor-pointer justify-center rounded-xl px-6 text-sm font-semibold sm:w-auto"
          @click="onSearch"
        />
      </div>
    </div>
  </div>
</template>
