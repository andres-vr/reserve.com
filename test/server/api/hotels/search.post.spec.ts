import { setup } from '@nuxt/test-utils/e2e'
import { beforeEach, describe, expect, it } from 'vitest'
import { overrideMock, postJson, recordedRequests, resetMock, expectError, upstreamFailure } from '../../../utils/api'
import { JINKO_MOCK_URL } from '../../../utils/jinko-mock'

await setup({
  dev: true,
  env: {
    NUXT_JINKO_API_KEY: 'test-key',
    NUXT_JINKO_BASE_URL: JINKO_MOCK_URL,
    NUXT_UPSTASH_REDIS_REST_URL: '',
    NUXT_UPSTASH_REDIS_REST_TOKEN: ''
  },
  setupTimeout: 300000
})

const brusselsSearch = {
  cityName: 'Brussels',
  countryCode: 'BE',
  latitude: 50.85045,
  longitude: 4.34878,
  checkIn: '2026-12-18',
  checkOut: '2026-12-20',
  adults: 2,
  childrenAges: [],
  timezone: 'Europe/Brussels'
}

const brugesSearch = { ...brusselsSearch, cityName: 'Bruges', latitude: 51.20892, longitude: 3.22424 }

const jinkoBrusselsSearch = {
  city_name: 'Brussels',
  country_code: 'BE',
  checkin: '2026-12-18',
  checkout: '2026-12-20',
  timezone: 'Europe/Brussels',
  occupancies: [{ adults: 2, children_ages: [] }],
  sort_by: 'recommended',
  max_results: 50
}

const brusselsHotelIds = ['h1', 'h2', 'h3', 'h4']
const brugesHotelIds = Array.from({ length: 60 }, (_, index) => `b${index + 1}`)

beforeEach(async () => {
  await resetMock()
})

describe('POST /api/hotels/search', () => {
  it('returns every hotel of the stay in one response without duplicates', async () => {
    const result = await postJson('/api/hotels/search', brusselsSearch)

    expect(result.hotels.map((hotel) => hotel.hotelId)).toEqual(brusselsHotelIds)
    expect(result.hotels[0]?.images).toEqual([])

    const requests = await recordedRequests()
    expect(requests.map((request) => request.body)).toEqual([jinkoBrusselsSearch, { next_handle: 'nh-1' }])
  })

  it('caps a large result set at 50 hotels without fetching another page', async () => {
    const result = await postJson('/api/hotels/search', brugesSearch)

    expect(result.hotels).toHaveLength(50)
    expect(result.hotels.map((hotel) => hotel.hotelId)).toEqual(brugesHotelIds.slice(0, 50))
    expect((await recordedRequests()).map((request) => request.body)).toEqual([
      { ...jinkoBrusselsSearch, city_name: 'Bruges' }
    ])
  })

  it('rejects a checkout on or before checkin', async () => {
    await expectError(postJson('/api/hotels/search', { ...brusselsSearch, checkOut: brusselsSearch.checkIn }), 400)
    expect(await recordedRequests()).toHaveLength(0)
  })

  it('rejects a search without city coordinates', async () => {
    await expectError(postJson('/api/hotels/search', { ...brusselsSearch, latitude: undefined }), 400)
    expect(await recordedRequests()).toHaveLength(0)
  })

  it('maps an upstream failure to 502', async () => {
    await overrideMock('POST', '/v1/hotel_search', upstreamFailure)

    const message = await expectError(
      postJson('/api/hotels/search', { ...brusselsSearch, checkIn: '2026-12-21', checkOut: '2026-12-23' }),
      502
    )
    expect(message).toBe('Hotel search request failed: upstream exploded')
  })

  it('rejects an unusable upstream payload', async () => {
    await overrideMock('POST', '/v1/hotel_search', { status: 200, body: { hotels: [{ name: 'Missing id' }] } })

    const message = await expectError(
      postJson('/api/hotels/search', { ...brusselsSearch, checkIn: '2026-12-24', checkOut: '2026-12-26' }),
      502
    )
    expect(message).toContain('Hotel search returned an unexpected response')
  })
})
