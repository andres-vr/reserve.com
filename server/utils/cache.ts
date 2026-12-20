import { Redis } from '@upstash/redis'
import type { z } from 'zod'

const CACHE_TTL_SECONDS = 24 * 60 * 60

const { upstashRedisRestUrl: url, upstashRedisRestToken: token } = useRuntimeConfig()

  const config = useRuntimeConfig(event)
  const url = config.upstashRedisRestUrl || process.env.UPSTASH_REDIS_REST_URL
  const token = config.upstashRedisRestToken || process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null

export async function cacheGet<T extends z.ZodType>(key: string, schema: T): Promise<z.output<T> | null> {
  if (!redis) {
    return null
  }
  const parsed = schema.safeParse(await redis.get(key).catch(() => null))
  return parsed.success ? parsed.data : null
}

export async function cacheSet(key: string, value: unknown): Promise<void> {
  if (!redis) {
    return
  }
  await redis.set(key, value, { ex: CACHE_TTL_SECONDS }).catch(() => null)
}
