import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'

export const JINKO_MOCK_PORT = 43917
export const JINKO_MOCK_URL = `http://127.0.0.1:${JINKO_MOCK_PORT}`

type MockOverride = {
  method?: string
  path: string
  status?: number
  body?: unknown
  raw?: string
}

type RecordedRequest = {
  method: string
  path: string
  body: Record<string, unknown>
}

const overrides = new Map<string, MockOverride>()
const requests: RecordedRequest[] = []
let server: Server | null = null

function hotel(hotelId: string, name: string) {
  return {
    hotel_id: hotelId,
    name,
    city: 'Brussels',
    country: 'BE',
    star_rating: 4,
    rating: 8.6,
    review_count: 120,
    rooms: [],
    offers: [
      {
        offer_id: `${hotelId}_offer`,
        trip_item_token: `${hotelId}_token`,
        board_type: 'room_only',
        total_amount: 120,
        currency: 'EUR',
        total_amount_display: '€120',
        is_refundable: true,
        room_rates: []
      }
    ]
  }
}

function hotels(prefix: string, from: number, count: number) {
  return Array.from({ length: count }, (_, index) =>
    hotel(`${prefix}${from + index}`, `Hotel ${prefix}${from + index}`)
  )
}

const flightSearchResponse = {
  result: 'ok',
  offers: [
    {
      offer_id: 'off_1',
      origin: { code: 'BRU', name: 'Brussels' },
      destination: { code: 'JFK', name: 'New York' },
      total_duration_minutes: 600,
      outbound: {
        origin: 'BRU',
        destination: 'JFK',
        departure_datetime: '2026-12-18T10:00:00',
        arrival_datetime: '2026-12-18T20:00:00',
        stops: 0,
        segments: []
      },
      fares: [
        {
          trip_item_token: 'tok_1',
          cabin_class: 'economy',
          total_price: { value: 12345, currency: 'EUR', decimal_places: 2, display: '€123.45' }
        }
      ]
    }
  ]
}

const hotelSearchPages: Record<string, unknown> = {
  Brussels: { hotels: [hotel('h1', 'Hotel One'), hotel('h2', 'Hotel Two')], has_more: true, next_handle: 'nh-1' },
  'nh-1': {
    hotels: [hotel('h2', 'Hotel Two'), hotel('h3', 'Hotel Three'), hotel('h4', 'Hotel Four')],
    has_more: false,
    next_handle: null
  },
  Bruges: { hotels: hotels('b', 1, 55), has_more: true, next_handle: 'nh-bruges' },
  'nh-bruges': { hotels: hotels('b', 56, 5), has_more: false, next_handle: null }
}

const hotelReviews = {
  summary: { pros: ['Clean'], cons: [], categories: [] },
  reviews: [{ id: 'r1', score: 9, headline: 'Great', pros: 'Clean', cons: null, date: '2026-01-01' }]
}

function hotelDetails(hotelId: string) {
  return {
    hotel: { id: hotelId, name: 'Hotel One', city: 'Brussels', country_code: 'BE' },
    rooms: [{ id: 'room_1', name: 'Standard Room', amenities: [], bed_types: [], views: [] }]
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return {}
}

async function readRawBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of request) {
    chunks.push(Buffer.from(chunk))
  }
  return Buffer.concat(chunks).toString('utf8')
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function send(response: ServerResponse, status: number, raw: string) {
  response.writeHead(status, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(raw) })
  response.end(raw)
}

function defaultResponse(method: string, path: string, body: Record<string, unknown>): unknown {
  const hotelDetailsMatch = path.match(/^\/v1\/hotel_details\/(.+)$/)

  if (method === 'POST' && path === '/v1/flight_search') {
    return flightSearchResponse
  } else if (method === 'POST' && path === '/v1/hotel_search') {
    return hotelSearchPages[String(body.next_handle ?? body.city_name)]
  } else if (method === 'GET' && hotelDetailsMatch) {
    return hotelDetails(String(hotelDetailsMatch[1]))
  } else if (method === 'GET' && path.startsWith('/v1/hotel_reviews/')) {
    return hotelReviews
  }
  return undefined
}

async function handleRequest(request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? '/', JINKO_MOCK_URL)
  const method = request.method ?? 'GET'
  const path = url.pathname
  const raw = await readRawBody(request)

  if (method === 'POST' && path === '/__mock/reset') {
    overrides.clear()
    requests.length = 0
    send(response, 200, JSON.stringify({ ok: true }))
    return
  }

  if (method === 'POST' && path === '/__mock/override') {
    const override = asRecord(parseJson(raw)) as MockOverride
    overrides.set(`${override.method ?? '*'} ${override.path}`, override)
    send(response, 200, JSON.stringify({ ok: true }))
    return
  }

  if (method === 'GET' && path === '/__mock/requests') {
    send(response, 200, JSON.stringify(requests))
    return
  }

  const body = asRecord(parseJson(raw))
  requests.push({ method, path, body })

  const override = overrides.get(`${method} ${path}`) ?? overrides.get(`* ${path}`)
  const fallback = defaultResponse(method, path, body)

  if (override) {
    send(response, override.status ?? 200, override.raw ?? JSON.stringify(override.body))
  } else if (!fallback) {
    send(response, 404, JSON.stringify({ error: { message: `No Jinko mock for ${method} ${path}` } }))
  } else {
    send(response, 200, JSON.stringify(fallback))
  }
}

export function startJinkoMock(): Promise<void> {
  return new Promise((resolve, reject) => {
    server = createServer((request, response) => {
      void handleRequest(request, response).catch(() => {
        send(response, 500, JSON.stringify({ error: { message: 'Mock server failure' } }))
      })
    })
    server.once('error', reject)
    server.listen(JINKO_MOCK_PORT, '127.0.0.1', () => resolve())
  })
}

export function stopJinkoMock(): Promise<void> {
  return new Promise((resolve) => {
    if (!server) {
      resolve()
      return
    }
    server.close(() => resolve())
    server = null
  })
}
