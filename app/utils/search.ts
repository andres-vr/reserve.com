import { clamp } from 'radashi'
import dayjs from 'dayjs'

export const DATE_FORMATS = {
  shortDate: 'MMM D',
  month: 'MMMM YY',
  shortMonth: 'MMM YY'
} as const

export const DATE_HORIZON_MONTHS = 12

export const ANY_PRICE = { priceMin: 0, priceMax: Number.MAX_SAFE_INTEGER } as const

interface PriceFilter {
  priceMin: number
  priceMax: number
}
interface PriceBounds {
  min: number
  max: number
}

export function priceFilterActive(filter: PriceFilter, bounds: PriceBounds | null): boolean {
  return !!bounds && (filter.priceMin > bounds.min || filter.priceMax < bounds.max)
}

export function priceMatchesFilter(price: number | null, filter: PriceFilter): boolean {
  return price === null || (price >= filter.priceMin && price <= filter.priceMax)
}

export function priceFilterRange(filter: PriceFilter, bounds: PriceBounds): number[] {
  return [clamp(filter.priceMin, bounds.min, bounds.max), clamp(filter.priceMax, bounds.min, bounds.max)]
}

export const DEFAULT_GUESTS: Record<SearchMode, Guests> = {
  hotels: { adults: 2, childrenAges: [] },
  flights: { adults: 1, childrenAges: [] }
}

export const DEFAULT_HOTEL_FILTERS: HotelSearchFilters = {
  ...ANY_PRICE,
  chains: [],
  types: []
}

export const HOTEL_SORT_OPTIONS: { label: string; value: HotelSearchSort }[] = [
  { label: 'Recommended', value: 'recommended' },
  { label: 'Price: low to high', value: 'lowest' }
]

export function stayNights(dates: DatesSelection): number {
  if (!dates.start || !dates.end) {
    return 1
  }
  return Math.max(1, dayjs(dates.end).diff(dayjs(dates.start), 'day'))
}

export function defaultSearchState(): SearchState {
  return {
    mode: 'hotels',
    dates: { start: null, end: null },
    guests: { ...DEFAULT_GUESTS.hotels },
    hotels: {
      city: null
    },
    flights: {
      origin: null,
      destination: null,
      trip: 'roundtrip',
      legs: [],
      cabinClass: 'economy'
    }
  }
}

export function defaultFilterState(): FilterState {
  return {
    hotels: {
      view: 'grid',
      sort: 'recommended',
      filters: { ...DEFAULT_HOTEL_FILTERS }
    },
    flights: {
      filters: { ...ANY_PRICE },
      airlines: []
    }
  }
}

export function formatShortDate(date: string): string {
  return dayjs(date).format(DATE_FORMATS.shortDate)
}

export const GUESTS = {
  adults: { min: 1 },
  children: { min: 0 },
  total: 10
} as const
