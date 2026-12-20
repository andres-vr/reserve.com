import { createLoader, createParser, createSerializer, parseAsArrayOf } from 'vue-qs'
import type { inferParserType, Nullable } from 'vue-qs'
import type { z } from 'zod'

const DEFAULT_SEARCH = defaultSearchState()
const values = SearchQueryValueSchema.shape

function parseAsSchema<T extends z.ZodType>(schema: T) {
  return createParser<z.output<T>>({
    parse: (value) => schema.safeParse(value).data ?? null,
    serialize: String
  })
}

const parseAsCity = createParser<City>({
  parse: (value) => {
    const [name, countryCode] = value.split('|')
    return cities.find((city) => city.name === name && city.countryCode === countryCode) ?? null
  },
  serialize: (city) => `${city.name}|${city.countryCode}`
})

const parseAsFlightLocation = createParser<FlightLocation>({
  parse: flightLocationFromCode,
  serialize: (location) => location.code
})

const parseAsFlightLeg = createParser<FlightLegDraft>({
  parse: (value) => {
    const [origin = '', destination = '', departureDate = ''] = value.split(':')
    const leg = {
      origin: flightLocationFromCode(origin),
      destination: flightLocationFromCode(destination),
      departureDate: values.date.safeParse(departureDate).data ?? null
    }
    return leg.origin && leg.destination && leg.departureDate ? leg : null
  },
  serialize: (leg) => [leg.origin?.code, leg.destination?.code, leg.departureDate].join(':'),
  eq: (first, second) =>
    first.origin?.code === second.origin?.code &&
    first.destination?.code === second.destination?.code &&
    first.departureDate === second.departureDate
})

export const searchQueryParsers = {
  mode: parseAsSchema(values.mode).withDefault(DEFAULT_SEARCH.mode),
  checkin: parseAsSchema(values.date),
  checkout: parseAsSchema(values.date),
  adults: parseAsSchema(values.adults),
  childAges: parseAsArrayOf(parseAsSchema(values.childAge)).withDefault([]),
  city: parseAsCity,
  origin: parseAsFlightLocation,
  destination: parseAsFlightLocation,
  trip: parseAsSchema(values.trip).withDefault(DEFAULT_SEARCH.flights.trip),
  legs: parseAsArrayOf(parseAsFlightLeg).withDefault([]),
  cabin: parseAsSchema(values.cabin).withDefault(DEFAULT_SEARCH.flights.cabinClass)
}

type SearchQueryValues = inferParserType<typeof searchQueryParsers>

export const SEARCH_QUERY_KEYS = Object.keys(searchQueryParsers)
export const loadSearchQuery = createLoader(searchQueryParsers)
export const serializeSearchQuery = createSerializer(searchQueryParsers)

function isCompleteLeg(leg: FlightLegDraft): boolean {
  return !!leg.origin && !!leg.destination && !!leg.departureDate
}

export function searchQueryValues(search: SearchState): Nullable<SearchQueryValues> {
  const guests = DEFAULT_GUESTS[search.mode]
  const shared = {
    mode: search.mode,
    checkin: search.dates.start,
    checkout: search.dates.end,
    adults: search.guests.adults === guests.adults ? null : search.guests.adults,
    childAges: search.guests.childrenAges.length ? search.guests.childrenAges : null
  }
  if (search.mode === 'flights') {
    const { origin, destination, trip, legs, cabinClass } = search.flights
    return { ...shared, city: null, origin, destination, trip, legs: legs.filter(isCompleteLeg), cabin: cabinClass }
  }
  return {
    ...shared,
    city: search.hotels.city,
    origin: null,
    destination: null,
    trip: null,
    legs: null,
    cabin: null
  }
}

export function searchStateFromQuery(query: SearchQueryValues): SearchState {
  const guests = DEFAULT_GUESTS[query.mode]
  const oneway = query.mode === 'flights' && query.trip === 'oneway'
  return {
    mode: query.mode,
    dates: { start: query.checkin, end: oneway ? null : query.checkout },
    guests: { adults: query.adults ?? guests.adults, childrenAges: query.childAges },
    hotels: { city: query.city },
    flights: {
      origin: query.origin,
      destination: query.destination,
      trip: query.trip,
      legs: query.legs,
      cabinClass: query.cabin
    }
  }
}
