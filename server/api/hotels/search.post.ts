import { searchHotels } from '../../services/hotels.service'

export default defineEventHandler(async (event) => {
  const request = await readValidatedBody(event, HotelSearchRequestSchema.parse)
  return searchHotels(event, request)
})

defineRouteMeta({
  openAPI: {
    description:
      'Search every hotel for a city and stay via the Jinko hotel search API, keyed latitude:longitude:checkIn:checkOut',
    tags: ['hotels'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              cityName: { type: 'string' },
              countryCode: { type: 'string' },
              latitude: { type: 'number' },
              longitude: { type: 'number' },
              checkIn: { type: 'string', format: 'date' },
              checkOut: { type: 'string', format: 'date' },
              timezone: { type: 'string' }
            },
            required: ['cityName', 'countryCode', 'latitude', 'longitude', 'checkIn', 'checkOut', 'timezone']
          },
          example: {
            cityName: 'Brussels',
            countryCode: 'BE',
            latitude: 50.85045,
            longitude: 4.34878,
            checkIn: '2026-12-18',
            checkOut: '2026-12-19',
            timezone: 'Europe/Brussels'
          }
        }
      }
    },
    responses: {
      200: { description: 'Every hotel for the stay with rooms and bookable offers' },
      400: { description: 'Invalid request body' },
      502: { description: 'Upstream hotel search failed' }
    }
  }
})
