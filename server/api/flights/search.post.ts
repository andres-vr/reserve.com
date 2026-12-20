import { searchFlights } from '../../services/flights.service'

export default defineEventHandler(async (event) => {
  const request = await readValidatedBody(event, FlightSearchRequestSchema.parse)
  return searchFlights(event, request)
})

defineRouteMeta({
  openAPI: {
    description:
      'Search flight offers per leg via the Jinko flight search API. Every leg is a one way search for one adult, keyed origin:destination:date',
    tags: ['flights'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            oneOf: [
              {
                type: 'object',
                properties: {
                  trip: { type: 'string', enum: ['oneway'] },
                  origin: { type: 'string', description: 'IATA airport or city code' },
                  destination: { type: 'string', description: 'IATA airport or city code' },
                  departureDate: { type: 'string', format: 'date' }
                },
                required: ['trip', 'origin', 'destination', 'departureDate']
              },
              {
                type: 'object',
                properties: {
                  trip: { type: 'string', enum: ['roundtrip'] },
                  origin: { type: 'string', description: 'IATA airport or city code' },
                  destination: { type: 'string', description: 'IATA airport or city code' },
                  departureDate: { type: 'string', format: 'date' },
                  returnDate: { type: 'string', format: 'date' }
                },
                required: ['trip', 'origin', 'destination', 'departureDate', 'returnDate']
              },
              {
                type: 'object',
                properties: {
                  trip: { type: 'string', enum: ['multicity'] },
                  legs: {
                    type: 'array',
                    minItems: 2,
                    maxItems: 6,
                    items: {
                      type: 'object',
                      properties: {
                        origin: { type: 'string' },
                        destination: { type: 'string' },
                        departureDate: { type: 'string', format: 'date' }
                      },
                      required: ['origin', 'destination', 'departureDate']
                    }
                  }
                },
                required: ['trip', 'legs']
              }
            ]
          },
          example: {
            trip: 'roundtrip',
            origin: 'BRU',
            destination: 'JFK',
            departureDate: '2026-12-18',
            returnDate: '2026-12-25'
          }
        }
      }
    },
    responses: {
      200: { description: 'Flight offers per leg, keyed origin:destination:date' },
      400: { description: 'Invalid request body' },
      502: { description: 'Upstream flight search failed' }
    }
  }
})
