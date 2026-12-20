import { max, min, sift, sort as sortBy, unique } from 'radashi'
import dayjs from 'dayjs'

const HOTEL_PAGE_SIZE = 20
const HOTEL_PROPERTY_TYPES: HotelPropertyType[] = ['hotel', 'hostel']

function ratingMatchesFilter(rating: number | null | undefined, minRating: number | undefined): boolean {
  return minRating === undefined || (rating != null && rating >= minRating)
}

export function useHotelSearch() {
  const searchStore = useSearchStore()
  const filtersStore = useFiltersStore()
  const request = useState<HotelSearchRequest | null>('hotel-search-request', () => null)
  const page = useState<number>('hotel-search-page', () => 1)

  const query = useQuery({
    key: () => ['hotels', request.value ? hotelSearchKey(request.value) : null],
    query: () => $fetch<HotelSearchResponse>('/api/hotels/search', { method: 'POST', body: request.value }),
    enabled: false,
    meta: { errorToast: true }
  })

  function search() {
    request.value = hotelSearchRequest(searchStore.$state)
    page.value = 1
    if (!request.value) {
      return Promise.resolve()
    }
    return query.refetch()
  }

  const filters = computed<HotelSearchFilters>({
    get: () => filtersStore.hotels.filters,
    set: (value) => {
      filtersStore.hotels.filters = value
    }
  })

  const sort = computed<HotelSearchSort>({
    get: () => filtersStore.hotels.sort,
    set: (value) => {
      filtersStore.hotels.sort = value
    }
  })

  const nights = computed(() => stayNights(searchStore.dates))

  const hotels = computed<Hotel[]>(() => query.data.value?.hotels ?? [])

  function hotelById(id: string): Hotel | null {
    return hotels.value.find((hotel) => hotel.hotelId === id) ?? null
  }

  const stayLabel = computed<string | undefined>(() => {
    const { dates, guests } = searchStore
    if (!dates.start || !dates.end) {
      return undefined
    }
    const parts = [
      `${formatShortDate(dates.start)} – ${dayjs(dates.end).format('MMM D, YYYY')}`,
      pluralize(nights.value, 'night', 'nights'),
      pluralize(guests.adults, 'adult', 'adults'),
      guests.childrenAges.length > 0 ? pluralize(guests.childrenAges.length, 'child', 'children') : null
    ]
    return sift(parts).join(' · ')
  })

  function pricePerNight(hotel: Hotel): number | null {
    const total = hotelCheapestOffer(hotel)?.totalAmount
    if (total == null) {
      return null
    }
    return total / nights.value
  }

  const filtersLoading = computed(() => query.isLoading.value || (!query.data.value && !query.error.value))

  const priceBounds = computed(() => {
    const prices = sift(hotels.value.map(pricePerNight))
    const lowest = min(prices)
    const highest = max(prices)
    if (lowest == null || highest == null) {
      return null
    }
    const floor = Math.floor(lowest)
    return { min: floor, max: Math.max(Math.ceil(highest), floor + 10) }
  })

  const availableTypes = computed<HotelPropertyType[]>(() => {
    const present = new Set([...hotels.value.map(hotelPropertyType), ...filters.value.types])
    return HOTEL_PROPERTY_TYPES.filter((type) => present.has(type))
  })

  const availableChains = computed(() => {
    const present = new Set([...hotels.value.map((hotel) => hotelChainFromName(hotel.name)), ...filters.value.chains])
    return hotelChains.filter((chain) => present.has(chain.slug))
  })

  const ratingThresholds = computed<number[]>(() => {
    const ratings = sift(
      hotels.value.map((hotel) => {
        if (hotel.rating == null) {
          return null
        }
        return Math.floor(hotel.rating)
      })
    )
    if (filters.value.minRating !== undefined) {
      ratings.push(filters.value.minRating)
    }
    return sortBy(unique(ratings), (value) => value, 'desc')
  })

  const filteredHotels = computed<Hotel[]>(() => {
    const active = filters.value

    const visible = hotels.value.filter(
      (hotel) =>
        priceMatchesFilter(pricePerNight(hotel), active) &&
        ratingMatchesFilter(hotel.rating, active.minRating) &&
        (!active.chains.length || active.chains.includes(hotelChainFromName(hotel.name) ?? '')) &&
        (!active.types.length || active.types.includes(hotelPropertyType(hotel)))
    )

    if (sort.value !== 'lowest') {
      return visible
    }
    return sortBy(visible, (hotel) => pricePerNight(hotel) ?? Number.POSITIVE_INFINITY)
  })

  const pagedHotels = computed<Hotel[]>(() =>
    filteredHotels.value.slice((page.value - 1) * HOTEL_PAGE_SIZE, page.value * HOTEL_PAGE_SIZE)
  )

  return {
    request,
    query,
    page,
    pageSize: HOTEL_PAGE_SIZE,
    filters,
    sort,
    search,
    stayLabel,
    hotels,
    hotelById,
    filteredHotels,
    pagedHotels,
    nights,
    pricePerNight,
    priceBounds,
    filtersLoading,
    availableTypes,
    availableChains,
    ratingThresholds
  }
}
