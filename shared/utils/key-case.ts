import { camel, snake } from 'radashi'

function renameKeys(value: unknown, rename: (key: string) => string): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => renameKeys(item, rename))
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [rename(key), renameKeys(item, rename)]))
  }
  return value
}

export function camelKeys(value: unknown): unknown {
  return renameKeys(value, camel)
}

export function snakeKeys(value: unknown): unknown {
  return renameKeys(value, snake)
}
