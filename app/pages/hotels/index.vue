<script setup lang="ts">
  import { clamp } from 'radashi'

  const searchStore = useSearchStore()
  const filtersStore = useFiltersStore()
  const queryCache = useQueryCache()
  const { request, query, page, pageSize, filters, sort, search, stayLabel, filteredHotels, pagedHotels } =
    useHotelSearch()

  const hotels = computed(() => filteredHotels.value)
  const totalResults = computed(() => filteredHotels.value.length)
  const isLoading = computed(() => query.isLoading.value)

  watch(
    [filters, sort],
    () => {
      page.value = 1
    },
    { deep: true }
  )

  const cityName = computed(() =>
    searchStore.hotels.city
      ? `${searchStore.hotels.city.name}, ${countryNameFromCode(searchStore.hotels.city.countryCode)}`
      : ''
  )

  const cityFlagCode = computed(() => searchStore.hotels.city?.countryCode ?? '')

  const view = computed<'grid' | 'map'>({
    get: () => filtersStore.hotels.view,
    set: (value) => {
      filtersStore.hotels.view = value
    }
  })
  const selectedHotelId = ref<string | null>(null)
  const mapList = ref<HTMLElement | null>(null)

  const selectedHotel = computed(() => hotels.value.find((hotel) => hotel.hotelId === selectedHotelId.value) ?? null)

  function onMapSelect(id: string) {
    selectedHotelId.value = id
    const index = hotels.value.findIndex((hotel) => hotel.hotelId === id)
    if (index >= 0) {
      page.value = Math.floor(index / pageSize) + 1
    }
    nextTick(() => {
      const container = mapList.value
      const card = document.getElementById(`hotel-map-card-${id}`)
      if (!container || !card) {
        return
      }
      const containerRect = container.getBoundingClientRect()
      const cardRect = card.getBoundingClientRect()
      const top =
        cardRect.top - containerRect.top + container.scrollTop - (container.clientHeight - cardRect.height) / 2
      container.scrollTop = clamp(top, 0, null)
    })
  }

  function onCardSelect(id: string) {
    selectedHotelId.value = id
  }

  function prefetchDetails(hotel: Hotel) {
    void queryCache.refresh(queryCache.ensure(hotelDetailsQuery(hotel.hotelId)))
  }

  onMounted(() => {
    if (!hotelSearchRequest(searchStore.$state)) {
      navigateTo('/')
      return
    }
    if (!request.value) {
      void search()
    }
  })

  useSeoMeta({
    title: computed(() =>
      searchStore.hotels.city ? `Hotels in ${searchStore.hotels.city.name} · reserve.com` : 'Hotels · reserve.com'
    )
  })
</script>

<template>
  <div v-if="view === 'map'" class="flex h-[calc(100dvh-var(--ui-header-height))] w-full overflow-hidden">
    <aside class="hidden w-[24rem] shrink-0 flex-col border-r border-default bg-default lg:flex">
      <div class="flex flex-col gap-2 border-b border-default p-3">
        <div class="flex items-center gap-2">
          <UButton
            label="Grid"
            icon="i-lucide-layout-grid"
            size="sm"
            color="neutral"
            variant="solid"
            class="cursor-pointer shadow-sm"
            @click="view = 'grid'"
          />

          <div class="min-w-0">
            <p class="flex items-center gap-1.5 truncate text-sm font-semibold text-highlighted">
              <AppFlag v-if="cityFlagCode" :code="cityFlagCode" />
              {{ cityName }}
            </p>
            <p class="truncate text-xs text-muted">
              <template v-if="stayLabel">{{ stayLabel }}</template>
              <template v-if="totalResults"> · {{ pluralize(totalResults, 'property', 'properties') }}</template>
            </p>
          </div>

          <ULink to="/" class="ms-auto shrink-0 text-sm font-medium text-primary">Modify search</ULink>
        </div>

        <HotelsFiltersBar v-model="filters" v-model:sort="sort" />
      </div>

      <div ref="mapList" class="min-h-0 flex-1 overflow-y-auto p-3">
        <div v-if="isLoading" class="flex flex-col gap-3">
          <USkeleton v-for="n in 4" :key="n" class="h-64 rounded-xl" />
        </div>

        <div v-else-if="hotels.length" class="flex flex-col gap-3">
          <div v-for="hotel in pagedHotels" :id="`hotel-map-card-${hotel.hotelId}`" :key="hotel.hotelId">
            <HotelsMapCard
              :hotel="hotel"
              :selected="hotel.hotelId === selectedHotelId"
              @select="onCardSelect(hotel.hotelId)"
              @open="prefetchDetails(hotel)"
              @prefetch="prefetchDetails(hotel)"
            />
          </div>

          <div v-if="totalResults > pageSize" class="flex justify-center pt-2">
            <UPagination v-model:page="page" :total="totalResults" :items-per-page="pageSize" size="sm" />
          </div>
        </div>

        <UEmpty
          v-else
          icon="i-lucide-search-x"
          title="No hotels found"
          description="Try different dates, fewer guests, or another city."
          :actions="[{ label: 'New search', to: '/', color: 'primary' }]"
        />
      </div>
    </aside>

    <div class="relative min-h-0 min-w-0 flex-1">
      <HotelsMap :hotels="hotels" :selected-id="selectedHotelId" @select="onMapSelect" class="absolute inset-0" />

      <div class="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-2 p-3 sm:p-4 lg:hidden">
        <div
          class="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-default bg-default/95 p-2 shadow-lg backdrop-blur"
        >
          <UButton
            label="Grid"
            icon="i-lucide-layout-grid"
            size="sm"
            color="neutral"
            variant="solid"
            class="cursor-pointer shadow-sm"
            @click="view = 'grid'"
          />

          <div class="min-w-0">
            <p class="flex items-center gap-1.5 truncate text-sm font-semibold text-highlighted">
              <AppFlag v-if="cityFlagCode" :code="cityFlagCode" />
              {{ cityName }}
            </p>
            <p class="truncate text-xs text-muted">
              <template v-if="stayLabel">{{ stayLabel }}</template>
              <template v-if="totalResults"> · {{ pluralize(totalResults, 'property', 'properties') }}</template>
            </p>
          </div>

          <ULink to="/" class="ms-auto text-sm font-medium text-primary"> Modify search </ULink>
        </div>

        <HotelsFiltersBar v-model="filters" v-model:sort="sort" class="pointer-events-auto" />
      </div>

      <div class="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center p-3 sm:p-4 lg:hidden">
        <div v-if="selectedHotel" class="pointer-events-auto relative w-full max-w-md">
          <HotelsMapCard
            :hotel="selectedHotel"
            :selected="true"
            @open="prefetchDetails(selectedHotel)"
            @prefetch="prefetchDetails(selectedHotel)"
          />
          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="solid"
            size="xs"
            square
            class="absolute -top-2 -end-2 cursor-pointer shadow-md"
            aria-label="Close hotel card"
            @click="selectedHotelId = null"
          />
        </div>

        <div
          v-else-if="hotels.length"
          class="pointer-events-auto rounded-full border border-default bg-default/95 px-4 py-2 text-xs text-muted shadow-lg backdrop-blur"
        >
          Tap a marker to see details
        </div>
      </div>

      <div
        v-if="isLoading"
        class="absolute inset-0 z-10 flex items-center justify-center bg-default/40 backdrop-blur-[1px]"
      >
        <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin text-primary" />
      </div>

      <div v-else-if="!hotels.length" class="absolute inset-0 z-10 flex items-center justify-center p-6 lg:hidden">
        <UEmpty
          icon="i-lucide-search-x"
          title="No hotels found"
          description="Try different dates, fewer guests, or another city."
          :actions="[{ label: 'New search', to: '/', color: 'primary' }]"
        />
      </div>
    </div>
  </div>

  <div v-else class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="min-w-0">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight text-highlighted">
            <AppFlag v-if="cityFlagCode" :code="cityFlagCode" />
            {{ cityName }}
          </h1>
          <p class="mt-1 text-sm text-muted">
            <template v-if="stayLabel">{{ stayLabel }}</template>
            <template v-if="totalResults"> · {{ pluralize(totalResults, 'property', 'properties') }}</template>
          </p>
        </div>

        <div class="flex items-center gap-4">
          <div class="flex items-center gap-1 rounded-lg border border-default p-0.5">
            <UButton
              label="Grid"
              icon="i-lucide-layout-grid"
              size="xs"
              color="primary"
              variant="soft"
              @click="view = 'grid'"
            />
            <UButton label="Map" icon="i-lucide-map" size="xs" color="neutral" variant="ghost" @click="view = 'map'" />
          </div>
          <ULink to="/" class="text-sm font-medium text-primary"> Modify search </ULink>
        </div>
      </div>

      <SearchBox />
    </div>

    <div class="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start">
      <div class="hidden w-72 shrink-0 lg:block">
        <div class="sticky top-20">
          <HotelsFiltersSidebar v-model="filters" v-model:sort="sort" />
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
            <HotelsFiltersSidebar v-model="filters" v-model:sort="sort" />
          </template>
        </USlideover>

        <div v-if="isLoading" class="grid gap-3">
          <USkeleton v-for="n in 6" :key="n" class="h-44 rounded-xl" />
        </div>

        <template v-else-if="hotels.length">
          <HotelsResultsGrid :hotels="pagedHotels" @select="prefetchDetails" @prefetch="prefetchDetails" />

          <div v-if="totalResults > pageSize" class="mt-8 flex justify-center">
            <UPagination v-model:page="page" :total="totalResults" :items-per-page="pageSize" />
          </div>
        </template>

        <UEmpty
          v-else
          icon="i-lucide-search-x"
          title="No hotels found"
          description="Try different dates, fewer guests, or another city."
          :actions="[{ label: 'New search', to: '/', color: 'primary' }]"
        />
      </div>
    </div>
  </div>
</template>
