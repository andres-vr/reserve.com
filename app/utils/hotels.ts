import { sift, unique } from 'radashi'

const HOTEL_IMAGE_LIMIT = 10

export function hotelSearchRequest(search: SearchState): HotelSearchRequest | null {
  const { city } = search.hotels
  const { start, end } = search.dates
  if (!city || !start || !end) {
    return null
  }
  return {
    cityName: city.name,
    countryCode: city.countryCode,
    latitude: city.lat,
    longitude: city.lng,
    checkIn: start,
    checkOut: end,
    adults: search.guests.adults,
    childrenAges: search.guests.childrenAges,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  }
}

export function imageBasename(image: string): string {
  return image.split('/').pop()?.split(/[?#]/)[0] ?? image
}

export function uniqueImages(candidates: (string | null | undefined)[]): string[] {
  return unique(sift(candidates), imageBasename).slice(0, HOTEL_IMAGE_LIMIT)
}

export function hotelCardImages(hotel: Hotel, extraImages: string[] = []): string[] {
  return uniqueImages([...hotel.images, ...extraImages, hotel.mainPhoto, hotel.thumbnail])
}

export function hotelCountryName(source: { country?: string | null; countryCode?: string | null }): string | null {
  const raw = (source.countryCode ?? source.country ?? '').trim()
  if (!raw) {
    return null
  }
  return raw.length === 2 ? countryNameFromCode(raw.toUpperCase()) : raw
}

export function hotelRatingColor(score: number): 'success' | 'warning' | 'neutral' {
  if (score >= 8) {
    return 'success'
  }
  if (score >= 7) {
    return 'warning'
  }
  return 'neutral'
}

export function hotelRatingFilterColor(value: number): 'success' | 'info' | 'warning' | 'neutral' {
  switch (Math.min(9, Math.floor(value))) {
    case 9:
      return 'success'
    case 8:
      return 'info'
    case 7:
      return 'warning'
    default:
      return 'neutral'
  }
}

export function hotelCheapestOffer(hotel: Hotel): HotelOffer | null {
  const lowest = Math.min(...hotel.offers.map((offer) => offer.totalAmount ?? Number.POSITIVE_INFINITY))
  return hotel.offers.find((offer) => (offer.totalAmount ?? Number.POSITIVE_INFINITY) === lowest) ?? null
}

export function hotelPropertyType(hotel: Hotel): HotelPropertyType {
  return /hostel/i.test(hotel.lodgingType ?? '') ? 'hostel' : 'hotel'
}

export function hotelPaymentTypeLabel(type: string): string {
  const label = type.replaceAll('_', ' ').replaceAll('-', ' ').trim()
  return label ? label.charAt(0).toUpperCase() + label.slice(1) : type
}

export function hotelOfferPrice(offer: HotelOffer): string | null {
  if (offer.totalAmount == null) {
    return null
  }
  return formatUsd(offer.totalAmount)
}

export function hotelTaxPrice(tax: HotelTax): string {
  const amount = minorUnitsAmount(tax.amountMoney?.value)
  if (amount == null) {
    return 'Included'
  }
  return formatUsd(amount)
}
