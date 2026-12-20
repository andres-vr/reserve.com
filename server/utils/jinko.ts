import type { H3Event } from 'h3'
import type { z } from 'zod'

const UPSTREAM_DETAIL_LIMIT = 300

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function jinkoHeaders(event: H3Event) {
  const { jinkoApiKey } = useRuntimeConfig(event)
  return {
    'X-API-Key': jinkoApiKey,
    'Content-Type': 'application/json'
  }
  return body.error?.message ?? body.message ?? body.detail
}

async function upstreamDetail(response: Response): Promise<string> {
  const text = await response.text().catch(() => '')
  const parsed = JinkoErrorSchema.safeParse(parseJson(text))
  const detail = parsed.success ? errorMessage(parsed.data) : undefined
  return (detail ?? text).slice(0, UPSTREAM_DETAIL_LIMIT)
}

async function jinkoRequest<T extends z.ZodType>(
  event: H3Event,
  path: string,
  init: RequestInit,
  schema: T,
  label: string
): Promise<z.output<T>> {
  const { jinkoBaseUrl, jinkoApiKey } = useRuntimeConfig(event)
  const response = await fetch(`${jinkoBaseUrl}${path}`, {
    ...init,
    headers: { 'X-API-Key': jinkoApiKey, 'Content-Type': 'application/json' }
  }).catch(() => null)

  if (!response) {
    throw createError({ statusCode: 502, message: `${label} could not be reached` })
  }

  if (!response.ok) {
    const detail = await upstreamDetail(response)
    throw createError({
      statusCode: 502,
      message: detail ? `${label} request failed: ${detail}` : `${label} request failed with status ${response.status}`
    })
  }

  const parsed = schema.safeParse(camelKeys(await response.json().catch(() => null)))
  if (!parsed.success) {
    throw createError({
      statusCode: 502,
      message: `${label} returned an unexpected response: ${parsed.error.issues[0]?.message ?? 'invalid payload'}`
    })
  }
  return parsed.data
}

export function jinkoPost<T extends z.ZodType>(
  event: H3Event,
  path: string,
  body: unknown,
  schema: T,
  label: string
): Promise<z.output<T>> {
  return jinkoRequest(event, path, { method: 'POST', body: JSON.stringify(snakeKeys(body)) }, schema, label)
}

export function jinkoGet<T extends z.ZodType>(
  event: H3Event,
  path: string,
  schema: T,
  label: string
): Promise<z.output<T>> {
  return jinkoRequest(event, path, { method: 'GET' }, schema, label)
}
