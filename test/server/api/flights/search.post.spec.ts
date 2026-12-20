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

const bruToJfk = { origin: 'BRU', destination: 'JFK', departureDate: '2026-12-18' }
const jfkToBru = { origin: 'JFK', destination: 'BRU', departureDate: '2026-12-25' }
const jfkToLhr = { origin: 'JFK', destination: 'LHR', departureDate: '2026-12-20' }

const flightKeys = {
  bruToJfk: 'BRU:JFK:2026-12-18',
  jfkToBru: 'JFK:BRU:2026-12-25',
  jfkToLhr: 'JFK:LHR:2026-12-20'
}

const onewaySearch = { trip: 'oneway', ...bruToJfk }
const roundtripSearch = { trip: 'roundtrip', ...bruToJfk, returnDate: jfkToBru.departureDate }
const multicitySearch = { trip: 'multicity', legs: [bruToJfk, jfkToLhr] }

function jinkoFlightSearch(leg: typeof bruToJfk) {
  return {
    origin: leg.origin,
    destination: leg.destination,
    departure_date: leg.departureDate,
    trip_type: 'oneway',
    adults: 1,
    children: 0,
    currency: 'USD',
    limit: 50
  }
}

beforeEach(async () => {
  await resetMock()
})

describe('POST /api/flights/search', () => {
  it('searches a one way trip as one leg keyed origin:destination:date', async () => {
    const result = await postJson('/api/flights/search', onewaySearch)

    expect(Object.keys(result)).toEqual([flightKeys.bruToJfk])
    expect(result[flightKeys.bruToJfk]?.offers[0]?.offerId).toBe('off_1')
    expect(result[flightKeys.bruToJfk]?.offers[0]?.fares[0]?.tripItemToken).toBe('tok_1')

    const requests = await recordedRequests()
    expect(requests.map((request) => request.body)).toEqual([jinkoFlightSearch(bruToJfk)])
  })

  it('searches a round trip as an outbound and a return one way leg', async () => {
    const result = await postJson('/api/flights/search', roundtripSearch)

    expect(Object.keys(result)).toEqual([flightKeys.bruToJfk, flightKeys.jfkToBru])

    const requests = await recordedRequests()
    expect(requests.map((request) => request.body)).toEqual([jinkoFlightSearch(bruToJfk), jinkoFlightSearch(jfkToBru)])
  })

  it('searches every multicity leg as a one way leg', async () => {
    const result = await postJson('/api/flights/search', multicitySearch)

    expect(Object.keys(result)).toEqual([flightKeys.bruToJfk, flightKeys.jfkToLhr])

    const requests = await recordedRequests()
    expect(requests.map((request) => request.body)).toEqual([jinkoFlightSearch(bruToJfk), jinkoFlightSearch(jfkToLhr)])
  })

  it('rejects a return date on or before departure', async () => {
    await expectError(postJson('/api/flights/search', { ...roundtripSearch, returnDate: bruToJfk.departureDate }), 400)
    expect(await recordedRequests()).toHaveLength(0)
  })

  it('rejects a multicity search with fewer than two legs', async () => {
    await expectError(postJson('/api/flights/search', { ...multicitySearch, legs: [bruToJfk] }), 400)
    expect(await recordedRequests()).toHaveLength(0)
  })

  it('rejects multicity legs out of date order', async () => {
    await expectError(postJson('/api/flights/search', { ...multicitySearch, legs: [jfkToLhr, bruToJfk] }), 400)
    expect(await recordedRequests()).toHaveLength(0)
  })

  it('rejects multicity legs on the same date', async () => {
    const sameDate = { ...jfkToLhr, departureDate: bruToJfk.departureDate }
    await expectError(postJson('/api/flights/search', { ...multicitySearch, legs: [bruToJfk, sameDate] }), 400)
    expect(await recordedRequests()).toHaveLength(0)
  })

  it('maps an upstream failure to 502 with the upstream message', async () => {
    await overrideMock('POST', '/v1/flight_search', upstreamFailure)

    const message = await expectError(postJson('/api/flights/search', onewaySearch), 502)
    expect(message).toBe('Flight search request failed: upstream exploded')
  })

  it('rejects an unusable upstream payload', async () => {
    await overrideMock('POST', '/v1/flight_search', { status: 200, body: { offers: 'not-an-array' } })

    const message = await expectError(postJson('/api/flights/search', onewaySearch), 502)
    expect(message).toContain('Flight search returned an unexpected response')
  })
})
