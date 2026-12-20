import { setup, $fetch } from '@nuxt/test-utils/e2e'
import { beforeEach, describe, expect, it } from 'vitest'
import { overrideMock, recordedRequests, resetMock, expectError, upstreamFailure } from '../../../utils/api'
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

const galleryImages = Array.from({ length: 12 }, (_, index) => `https://example.test/hotel-${index}.jpg`)

const hotelDetailsWithGallery = {
  hotel: { id: 'h1', name: 'Hotel One', city: 'Brussels', country_code: 'BE', images: galleryImages },
  rooms: [
    {
      id: 'room_1',
      name: 'Standard Room',
      amenities: [],
      bed_types: [],
      views: [],
      images: ['https://example.test/room-1.jpg']
    }
  ]
}

beforeEach(async () => {
  await resetMock()
})

describe('GET /api/hotels/[id]', () => {
  it('returns hotel details with reviews', async () => {
    const result = await $fetch('/api/hotels/h1')

    expect(result.hotel.id).toBe('h1')
    expect(result.hotel.name).toBe('Hotel One')
    expect(result.rooms[0]?.id).toBe('room_1')
    expect(result.reviews?.reviews[0]?.id).toBe('r1')

    const requests = await recordedRequests()
    expect(requests.map((request) => `${request.method} ${request.path}`)).toEqual([
      'GET /v1/hotel_details/h1',
      'GET /v1/hotel_reviews/h1'
    ])
  })

  it('caps hotel gallery images and omits room images', async () => {
    await overrideMock('GET', '/v1/hotel_details/h1', { status: 200, body: hotelDetailsWithGallery })

    const result = await $fetch('/api/hotels/h1')

    expect(result.hotel.images).toEqual(galleryImages.slice(0, 10))
    expect(result.rooms[0]).not.toHaveProperty('images')
  })

  it('keeps details when reviews fail', async () => {
    await overrideMock('GET', '/v1/hotel_reviews/h1', upstreamFailure)

    const result = await $fetch('/api/hotels/h1')

    expect(result.hotel.id).toBe('h1')
    expect(result.reviews).toBeNull()
  })

  it('rejects an unusable details payload', async () => {
    await overrideMock('GET', '/v1/hotel_details/h1', {
      status: 200,
      body: { hotel: { name: 'Missing id' }, rooms: [] }
    })

    const message = await expectError($fetch('/api/hotels/h1'), 502)
    expect(message).toContain('Hotel details returned an unexpected response')
  })

  it('maps a details outage to 502', async () => {
    await overrideMock('GET', '/v1/hotel_details/h1', upstreamFailure)

    const message = await expectError($fetch('/api/hotels/h1'), 502)
    expect(message).toBe('Hotel details request failed: upstream exploded')
  })
})
