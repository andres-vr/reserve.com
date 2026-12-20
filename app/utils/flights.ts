import { sift, unique } from 'radashi'
import dayjs from 'dayjs'

export const flightLocations: FlightLocation[] = cities.flatMap((city) =>
  city.airports.map((airport) => ({
    code: airport.code,
    name: airport.name,
    cityName: city.name,
    country: countryNameFromCode(city.countryCode),
    countryCode: city.countryCode,
    lat: airport.lat,
    lng: airport.lng,
    members: airport.members
  }))
)

export function flightLocationFromCode(code: string): FlightLocation | null {
  const upper = code.trim().toUpperCase()
  if (upper.length !== 3) {
    return null
  }
  return flightLocations.find((location) => location.code === upper) ?? null
}

function flightSearchLeg(leg: FlightLegDraft): FlightSearchLeg | null {
  if (!leg.origin || !leg.destination || !leg.departureDate) {
    return null
  }
  return { origin: leg.origin.code, destination: leg.destination.code, departureDate: leg.departureDate }
}

export function flightSearchRequest(search: SearchState): FlightSearchRequest | null {
  const { origin, destination, trip } = search.flights
  const { start, end } = search.dates
  const leg = flightSearchLeg({ origin, destination, departureDate: start })
  const legs = sift(search.flights.legs.map(flightSearchLeg))

  switch (trip) {
    case 'oneway':
      if (!leg) {
        return null
      }
      return { trip, ...leg }
    case 'roundtrip':
      if (!leg || !end) {
        return null
      }
      return { trip, ...leg, returnDate: end }
    case 'multicity':
      if (legs.length <= 1 || legs.length !== search.flights.legs.length) {
        return null
      }
      return { trip, legs }
  }
}

export function flightPassengers(guests: Guests): number {
  return guests.adults + guests.childrenAges.length
}

export function flightMoneyForPassengers(
  money: FlightMoney | null | undefined,
  passengers: number
): FlightMoney | null {
  if (!money) {
    return null
  }
  return {
    ...money,
    amount: money.amount == null ? money.amount : money.amount * passengers,
    value: money.value == null ? money.value : money.value * passengers
  }
}

export function bookableFares(offer: FlightOffer): FlightFare[] {
  return offer.fares.filter((fare) => !!fare.tripItemToken)
}

export function cheapestFare(offer: FlightOffer): FlightFare | null {
  const fares = bookableFares(offer)
  const lowest = Math.min(...fares.map((fare) => fare.totalPrice?.value ?? Number.POSITIVE_INFINITY))
  return fares.find((fare) => (fare.totalPrice?.value ?? Number.POSITIVE_INFINITY) === lowest) ?? null
}

export function offerHasCabin(offer: FlightOffer, cabin: FlightCabinClass): boolean {
  return offer.fares.some((fare) => !fare.cabinClass || fare.cabinClass === cabin)
}

export function flightMoneyValue(money: FlightMoney | null | undefined): number | null {
  return minorUnitsAmount(money?.value)
}

export function flightMoneyLabel(money: FlightMoney | null | undefined): string | null {
  const amount = flightMoneyValue(money)
  if (amount == null) {
    return null
  }
  return formatUsd(amount)
}

export function formatFlightTime(iso: string | null | undefined): string {
  if (!iso) {
    return ''
  }
  return dayjs(iso).format('h:mm A')
}

export function formatFlightDay(iso: string | null | undefined): string {
  if (!iso) {
    return ''
  }
  return dayjs(iso).format('ddd, MMM D')
}

export function formatFlightDuration(minutes: number | null | undefined): string {
  if (minutes == null) {
    return ''
  }
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) {
    return `${rest}m`
  }
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}

export function flightStopsLabel(stops: number | null | undefined): string {
  if (stops == null) {
    return ''
  }
  return stops === 0 ? 'Nonstop' : pluralize(stops, 'stop', 'stops')
}

export function flightAirlines(leg: FlightLeg | null | undefined): string {
  if (!leg) {
    return ''
  }
  if (leg.airlineName) {
    return leg.airlineName
  }
  const names = sift(leg.segments.map((segment) => segment.airlineName ?? segment.airline))
  return unique(names).join(' · ')
}

export function flightBrandLabel(brand: string | null | undefined): string | null {
  if (!brand) {
    return null
  }
  return brand.toLowerCase().replace(/(^|\s)\S/g, (char) => char.toUpperCase())
}

export function flightAircraft(leg: FlightLeg | null | undefined): string {
  if (!leg) {
    return ''
  }
  const names = sift(leg.segments.map((segment) => segment.aircraftName ?? segment.aircraft))
  return unique(names).join(' · ')
}

export function flightFlightNumbers(leg: FlightLeg | null | undefined): string {
  if (!leg) {
    return ''
  }
  return sift(
    leg.segments.map((segment) => {
      const carrier = segment.airline ?? ''
      const number = segment.flightNumber ?? ''
      return carrier && number ? `${carrier} ${number}` : carrier || number
    })
  ).join(' · ')
}

export function airlineLogoUrl(code: string, variant: 'logo' | 'lockup' = 'logo'): string {
  return `https://assets.duffel.com/img/airlines/for-light-background/full-color-${variant}/${code.toUpperCase()}.svg`
}

export function legAirlines(leg: FlightLeg | null | undefined) {
  if (!leg) {
    return []
  }
  const code = leg.airline?.trim().toUpperCase()
  if (code) {
    return [{ code, name: leg.airlineName?.trim() || code }]
  }
  const airlines = new Map<string, string>()
  for (const segment of leg.segments) {
    const segmentCode = segment.airline?.trim().toUpperCase()
    if (segmentCode && !airlines.has(segmentCode)) {
      airlines.set(segmentCode, segment.airlineName?.trim() || segmentCode)
    }
  }
  return [...airlines].map(([airlineCode, name]) => ({ code: airlineCode, name }))
}

export function offerAirlines(offer: FlightOffer) {
  const airlines = new Map<string, string>()
  for (const leg of [offer.outbound, offer.inbound]) {
    for (const airline of legAirlines(leg)) {
      if (!airlines.has(airline.code)) {
        airlines.set(airline.code, airline.name)
      }
    }
  }
  return [...airlines].map(([code, name]) => ({ code, name }))
}

export function offerAirlineCodes(offer: FlightOffer): string[] {
  return offerAirlines(offer).map((airline) => airline.code)
}

export function offerPrice(offer: FlightOffer, passengers: number): number | null {
  return flightMoneyValue(flightMoneyForPassengers(cheapestFare(offer)?.totalPrice, passengers))
}

export function flightMinutes(iso: string | null | undefined): number | null {
  if (!iso) {
    return null
  }
  const time = dayjs(iso)
  return time.hour() * 60 + time.minute()
}

export function offerDepartureMinutes(offer: FlightOffer): number | null {
  return flightMinutes(offer.outbound?.departureDatetime)
}

export function offerArrivalMinutes(offer: FlightOffer): number | null {
  return flightMinutes(offer.outbound?.arrivalDatetime)
}

export function flightTimeLabel(minutes: number): string {
  return dayjs().startOf('day').add(minutes, 'minute').format('h:mm A')
}
