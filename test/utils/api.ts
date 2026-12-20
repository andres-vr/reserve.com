import { $fetch } from '@nuxt/test-utils/e2e'
import { expect } from 'vitest'
import { JINKO_MOCK_URL } from './jinko-mock'

type RecordedRequest = {
  method: string
  path: string
  body: Record<string, unknown>
}

export type MockResponse = {
  status: number
  body: unknown
}

type RequestError = {
  statusCode?: number
  data?: {
    statusCode?: number
    message?: string
  }
}

export const upstreamFailure: MockResponse = {
  status: 500,
  body: { error: { message: 'upstream exploded' } }
}

export async function resetMock() {
  await fetch(`${JINKO_MOCK_URL}/__mock/reset`, { method: 'POST' })
}

export async function overrideMock(method: string, path: string, response: MockResponse) {
  await fetch(`${JINKO_MOCK_URL}/__mock/override`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ method, path, ...response })
  })
}

export async function recordedRequests(): Promise<RecordedRequest[]> {
  const response = await fetch(`${JINKO_MOCK_URL}/__mock/requests`)
  return (await response.json()) as RecordedRequest[]
}

export async function expectError(promise: Promise<unknown>, statusCode: number): Promise<string> {
  const caught = await promise.then(
    () => null,
    (error: unknown) => error as RequestError
  )
  expect(caught).not.toBeNull()
  expect(caught?.statusCode ?? caught?.data?.statusCode).toBe(statusCode)
  return caught?.data?.message ?? ''
}

export function postJson(path: string, body: unknown) {
  return $fetch(path, { method: 'POST', body })
}
