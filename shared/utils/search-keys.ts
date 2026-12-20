import type { FlightSearchLeg, FlightSearchRequest } from '../types/flights.types'
import type { HotelSearchKey } from '../types/hotels.types'

export function flightSearchLegs(request: FlightSearchRequest): FlightSearchLeg[] {
  const legs: FlightSearchLeg[] = []
  switch (request.trip) {
    case 'oneway':
      legs.push(request)
      break
    case 'roundtrip':
      legs.push(request, {
        origin: request.destination,
        destination: request.origin,
        departureDate: request.returnDate
      })
      break
    case 'multicity':
      legs.push(...request.legs)
      break
  }
  return legs
}

export function flightSearchKey(leg: FlightSearchLeg): string {
  return [leg.origin, leg.destination, leg.departureDate].join(':')
}

export function hotelSearchKey(search: HotelSearchKey): string {
  const childrenAges = [...search.childrenAges].sort((first, second) => first - second).join('-')
  return [search.latitude, search.longitude, search.checkIn, search.checkOut, search.adults, childrenAges].join(':')
}
