import type { H3Event } from 'h3'

const FLIGHT_SEARCH_LIMIT = 50

function toJinkoSearch(leg: FlightSearchLeg): JinkoFlightSearchRequest {
  return {
    origin: leg.origin,
    destination: leg.destination,
    departureDate: leg.departureDate,
    tripType: 'oneway',
    adults: 1,
    children: 0,
    currency: 'USD',
    limit: FLIGHT_SEARCH_LIMIT
  }
}

async function searchLeg(event: H3Event, leg: FlightSearchLeg): Promise<[string, JinkoFlightSearchResponse]> {
  const key = flightSearchKey(leg)
  const cached = await cacheGet(key, JinkoFlightSearchResponseSchema)
  if (cached) {
    return [key, cached]
  }
  const result = await jinkoPost(
    event,
    '/v1/flight_search',
    toJinkoSearch(leg),
    JinkoFlightSearchResponseSchema,
    'Flight search'
  )
  await cacheSet(key, result)
  return [key, result]
}

export async function searchFlights(event: H3Event, request: FlightSearchRequest): Promise<FlightSearchResponse> {
  const results = await Promise.all(flightSearchLegs(request).map((leg) => searchLeg(event, leg)))
  return Object.fromEntries(results)
}
