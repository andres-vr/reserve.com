import type { H3Event } from 'h3'

const HOTEL_SEARCH_LIMIT = 50
const HOTEL_MAX_PAGES = 25
const HOTEL_IMAGE_LIMIT = 10

function toJinkoSearch(request: HotelSearchRequest): JinkoHotelSearchRequest {
  return {
    cityName: request.cityName,
    countryCode: request.countryCode,
    checkin: request.checkIn,
    checkout: request.checkOut,
    timezone: request.timezone,
    occupancies: [{ adults: request.adults, childrenAges: request.childrenAges }],
    sortBy: 'recommended',
    maxResults: HOTEL_SEARCH_LIMIT
  }
}

function withCappedImages(hotel: Hotel): Hotel {
  return { ...hotel, images: hotel.images.slice(0, HOTEL_IMAGE_LIMIT) }
}

function pageCacheKey(searchKey: string, handle: string | null): string {
  return `${searchKey}:page:${handle ?? 'first'}`
}

async function fetchHotelPage(
  event: H3Event,
  request: HotelSearchRequest,
  searchKey: string,
  nextHandle: string | null
): Promise<JinkoHotelSearchResponse> {
  const cacheKey = pageCacheKey(searchKey, nextHandle)
  const cached = await cacheGet(cacheKey, JinkoHotelSearchResponseSchema)
  if (cached) {
    return cached
  }
  const body = nextHandle ? { nextHandle } : toJinkoSearch(request)
  const page = await jinkoPost(event, '/v1/hotel_search', body, JinkoHotelSearchResponseSchema, 'Hotel search')
  const capped = { ...page, hotels: page.hotels.map(withCappedImages) }
  await cacheSet(cacheKey, capped)
  return capped
}

async function fetchAllHotels(event: H3Event, request: HotelSearchRequest, searchKey: string): Promise<Hotel[]> {
  const hotels = new Map<string, Hotel>()
  let nextHandle: string | null = null
  for (let pageCount = 0; pageCount < HOTEL_MAX_PAGES; pageCount++) {
    const page = await fetchHotelPage(event, request, searchKey, nextHandle)
    for (const hotel of page.hotels) {
      if (hotels.size >= HOTEL_SEARCH_LIMIT) {
        break
      }
      if (!hotels.has(hotel.hotelId)) {
        hotels.set(hotel.hotelId, hotel)
      }
    }
    if (hotels.size >= HOTEL_SEARCH_LIMIT || !page.hasMore || !page.nextHandle) {
      break
    }
    nextHandle = page.nextHandle
  }
  return [...hotels.values()]
}

export async function searchHotels(event: H3Event, request: HotelSearchRequest): Promise<HotelSearchResponse> {
  const key = hotelSearchKey(request)
  const cached = await cacheGet(key, HotelSearchResponseSchema)
  if (cached) {
    return cached
  }
  const response: HotelSearchResponse = { hotels: await fetchAllHotels(event, request, key) }
  await cacheSet(key, response)
  return response
}

export async function hotelDetails(event: H3Event, id: string): Promise<HotelDetailsResponse> {
  const key = `hotels:details:${id}`
  const cached = await cacheGet(key, HotelDetailsResponseSchema)
  if (cached) {
    return cached
  }

  const path = encodeURIComponent(id)
  const [details, reviews] = await Promise.all([
    jinkoGet(event, `/v1/hotel_details/${path}`, JinkoHotelDetailsResponseSchema, 'Hotel details'),
    jinkoGet(event, `/v1/hotel_reviews/${path}`, JinkoHotelReviewsSchema, 'Hotel reviews').catch(() => null)
  ])
  const response: HotelDetailsResponse = {
    hotel: { ...details.hotel, images: details.hotel.images.slice(0, HOTEL_IMAGE_LIMIT) },
    rooms: details.rooms,
    reviews
  }
  await cacheSet(key, response)
  return response
}
