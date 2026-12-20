import { z } from 'zod'
import type { CalendarDate } from '@internationalized/date'
import { CitySchema } from './cities.types'
import { FlightCabinClassSchema, FlightSearchFiltersSchema } from './flights.types'
import { HotelSearchFiltersSchema, HotelSearchSortSchema } from './hotels.types'

export const SearchModeSchema = z.enum(['hotels', 'flights'])
export type SearchMode = z.infer<typeof SearchModeSchema>

export const SearchTripTypeSchema = z.enum(['oneway', 'roundtrip', 'multicity'])
export type SearchTripType = z.infer<typeof SearchTripTypeSchema>

export const HotelViewSchema = z.enum(['grid', 'map'])

export const GuestsSchema = z.object({
  adults: z.number().int().min(1),
  childrenAges: z.array(z.number().int().min(0).max(17))
})
export type Guests = z.infer<typeof GuestsSchema>

export const DatesSelectionSchema = z.object({
  start: z.iso.date().nullable(),
  end: z.iso.date().nullable()
})
export type DatesSelection = z.infer<typeof DatesSelectionSchema>

export const FlightLocationSchema = z.object({
  code: z.string(),
  name: z.string(),
  cityName: z.string(),
  country: z.string(),
  countryCode: z.string(),
  lat: z.number(),
  lng: z.number(),
  members: z.number()
})
export type FlightLocation = z.infer<typeof FlightLocationSchema>

export const FlightLegDraftSchema = z.object({
  origin: FlightLocationSchema.nullable(),
  destination: FlightLocationSchema.nullable(),
  departureDate: z.iso.date().nullable()
})
export type FlightLegDraft = z.infer<typeof FlightLegDraftSchema>

export const HotelSearchStateSchema = z.object({
  city: CitySchema.nullable()
})

export const FlightSearchStateSchema = z.object({
  origin: FlightLocationSchema.nullable(),
  destination: FlightLocationSchema.nullable(),
  trip: SearchTripTypeSchema,
  legs: z.array(FlightLegDraftSchema),
  cabinClass: FlightCabinClassSchema
})

export const SearchStateSchema = z.object({
  mode: SearchModeSchema,
  dates: DatesSelectionSchema,
  guests: GuestsSchema,
  hotels: HotelSearchStateSchema,
  flights: FlightSearchStateSchema
})
export type SearchState = z.infer<typeof SearchStateSchema>

export const HotelFilterStateSchema = z.object({
  view: HotelViewSchema,
  sort: HotelSearchSortSchema,
  filters: HotelSearchFiltersSchema
})

export const FlightFilterStateSchema = z.object({
  filters: FlightSearchFiltersSchema,
  airlines: z.array(z.string())
})

export const FilterStateSchema = z.object({
  hotels: HotelFilterStateSchema,
  flights: FlightFilterStateSchema
})
export type FilterState = z.infer<typeof FilterStateSchema>

export const SearchQueryValueSchema = z.object({
  mode: SearchModeSchema,
  date: z.iso.date(),
  adults: z.coerce.number().int().min(1),
  childAge: z.coerce.number().int().min(0).max(17),
  trip: SearchTripTypeSchema,
  cabin: FlightCabinClassSchema
})

export type DatesRange = {
  start: CalendarDate | undefined
  end: CalendarDate | undefined
}

export type PlaceSelectItem<T = unknown> = {
  value: T
  label: string
  description?: string
  search: string
  flag?: string
  trailing?: string
}
