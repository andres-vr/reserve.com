import { hotelDetails } from '../../services/hotels.service'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, HotelDetailsRequestSchema.parse)
  return hotelDetails(event, id)
})

defineRouteMeta({
  openAPI: {
    description: 'Get hotel details, rooms and guest reviews by hotel id',
    tags: ['hotels'],
    parameters: [
      {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string' }
      }
    ],
    responses: {
      200: { description: 'Hotel details, rooms and optional reviews' },
      400: { description: 'Invalid hotel id' },
      502: { description: 'Upstream hotel details failed' }
    }
  }
})
