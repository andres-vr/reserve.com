<script setup lang="ts">
  import { sift } from 'radashi'

  const searchStore = useSearchStore()

  const DESTINATIONS = [
    { name: 'Paris', countryCode: 'FR', image: '/images/destinations/paris.jpg' },
    { name: 'London', countryCode: 'GB', image: '/images/destinations/london.jpg' },
    { name: 'New York City', countryCode: 'US', image: '/images/destinations/new-york.jpg' },
    { name: 'Tokyo', countryCode: 'JP', image: '/images/destinations/tokyo.jpg' },
    { name: 'Rome', countryCode: 'IT', image: '/images/destinations/rome.jpg' },
    { name: 'Barcelona', countryCode: 'ES', image: '/images/destinations/barcelona.jpg' },
    { name: 'Dubai', countryCode: 'AE', image: '/images/destinations/dubai.jpg' },
    { name: 'Denpasar', countryCode: 'ID', image: '/images/destinations/denpasar.jpg' }
  ]

  const destinationCards = computed(() =>
    sift(
      DESTINATIONS.map((dest) => {
        const city = cities.find((c) => c.name === dest.name && c.countryCode === dest.countryCode)
        if (!city) {
          return null
        }
        return { ...city, image: dest.image }
      })
    )
  )

  function exploreDestination(city: City) {
    searchStore.mode = 'hotels'
    searchStore.hotels.city = city
    searchStore.dates = { start: isoDateFromToday({ days: 14 }), end: isoDateFromToday({ days: 17 }) }
    navigateTo('/hotels')
  }
</script>

<template>
  <div>
    <section
      class="relative overflow-hidden bg-gradient-to-br from-mint-950 via-mint-900 to-mint-700 px-6 pb-24 pt-20 text-center lg:pb-32 lg:pt-28"
    >
      <div
        class="pointer-events-none absolute inset-0 opacity-20"
        style="
          background-image: radial-gradient(circle at 20% 20%, white 1px, transparent 1px);
          background-size: 32px 32px;
        "
      />
      <div class="relative mx-auto max-w-3xl">
        <h1 class="text-3xl font-bold tracking-tight text-white sm:text-5xl">Find your next stay</h1>
        <p class="mt-4 text-base text-mint-100 sm:text-lg">
          Compare hotels from top providers and book at the best price.
        </p>

        <div class="mt-10 flex flex-col items-center gap-3">
          <SearchModeToggle />
          <SearchBox />
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-6xl px-6 py-14">
      <h2 class="text-2xl font-bold tracking-tight text-highlighted">Popular destinations</h2>
      <p class="mt-1 text-sm text-muted">Hand-picked cities travelers love</p>

      <div class="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <UButton
          v-for="city in destinationCards"
          :key="`${city.name}-${city.countryCode}`"
          variant="ghost"
          class="group relative aspect-[3/2] h-auto w-full cursor-pointer overflow-hidden rounded-xl p-0 text-left shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md"
          :ui="{ base: 'justify-start' }"
          @click="exploreDestination(city)"
        >
          <span class="absolute inset-0">
            <NuxtImg
              :src="city.image"
              :alt="city.name"
              loading="lazy"
              class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <span class="absolute bottom-0 left-0 p-3">
              <span class="block text-sm font-semibold text-white">{{ city.name }}</span>
              <span class="block text-xs text-white/80">{{ countryNameFromCode(city.countryCode) }}</span>
            </span>
          </span>
        </UButton>
      </div>
    </section>

    <PartnersMarquee class="mb-8" />
  </div>
</template>
