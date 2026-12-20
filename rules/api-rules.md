# API rules

Applies to `server/api/`, `server/services/`, and the Jinko calls they make.

## Handler shape

1. Validate input with the h3 helper and the domain schema.
2. Delegate to `server/services/`.
3. Return the result.

```ts
export default defineEventHandler(async (event) => {
  const request = await readValidatedBody(event, HotelSearchRequestSchema.parse)
  return searchHotels(event, request)
})
```

- **Handler first**: `export default defineEventHandler(...)` is the first statement; `defineRouteMeta` and helpers come after. Docs never lead a route file.
  - Keep it thin: validate, delegate, return. Formatting and external calls live in the service.
- Helpers: `getValidatedQuery`, `readValidatedBody`, `getValidatedRouterParams`. Never `readBody` + manual parsing, never untrusted `getQuery`.
- Pass `Schema.parse` (a function), not a schema object; do not mix styles. `safeParse` is banned in routes — it returns `{ success, data }`, which h3 treats as success.
- No `createError` for validation: h3 already turns `ZodError` into a 400 with `issues`. No manual `typeof` guards after validation.
- Rethrow h3 errors untouched (`if (isError(error)) throw error`); never wrap them in a 500.
- Never trust `event.context` for a body shape.

## Input and output schemas

- Every query, body, and params has a zod schema in `shared/types/<domain>.types.ts`; handler types are inferred in that same file. Never create standalone schema files.
- Derive with `pick` / `omit` / `extend`; never re-declare fields.

## Upstream errors

- Each external service is called only through its documented endpoint and auth mechanism for the
  fetch type it owns.
- Upstream failures include non-2xx responses, timeouts, network errors, and unusable success
  payloads. Map them to `createError({ statusCode: 502, message: <copy with the upstream error> })`.
- `server/utils/jinko.ts` owns the mapping, using the `label` the service passes:
  - network failure → `<label> could not be reached`;
  - non-ok status → `<label> request failed: <upstream message>`, where the message is the
    `error` / `error.message` / `message` / `detail` field parsed with `JinkoErrorSchema`
    (`shared/types/jinko.types.ts`), or the raw body, capped at 300 chars;
  - payload that fails the schema → `<label> returned an unexpected response: <first zod issue>`.
- The browser gets status plus that message. Never forward keys, tokens, or stack traces.
- An upstream service may return a success status with an error body and no data when the requested
  item does not exist. Treat that as an empty/not-found result in the service, not an outage.
- Successful upstream requests may be billable and failed ones are not; do not retry paid calls
  automatically beyond the service's deliberate retry policy.
- Success returns the normalized service result directly.

## Services

- Routes stay thin controllers: validate, call a service in `server/services/`, return the result.
- Services in `server/services/<domain>.service.ts` own everything below the route: business workflows and orchestration (one search per flight leg, following hotel `nextHandle` pages, hotel details + reviews), building camelCase Jinko requests, calling `jinkoPost(event, path, body, schema, label)` / `jinkoGet(event, path, schema, label)` from `server/utils/jinko.ts` with the domain schema, and Redis cache reads and writes. Handlers never build external URLs or read credentials.
- `jinko.ts` converts request bodies with `snakeKeys` and responses with `camelKeys` (`shared/utils/key-case.ts`) and validates them with `schema.safeParse`. Services and schemas never see snake_case.
- A shape change in an upstream payload is a `502`, not a client-side crash.
- Flight search is always priced for one adult in USD; hotel search uses a fixed occupancy of 2 adults. Passenger multiplication and filtering happen in the frontend.
- Read secrets from `useRuntimeConfig()`; never read env vars directly in services.
- Send each credential only to its own service; never forward it to docs, links, redirects, or another origin.
- Tests stub the external boundary; never change a service signature for a test.

## Tests

- Every route in `server/api/` has a test file in `test/server/api/` mirroring the route file path
  (e.g. `server/api/hotels/search.post.ts` → `test/server/api/hotels/search.post.spec.ts`): success
  path, validation 400, upstream failure 502, and unusable upstream payloads where the route parses a
  schema.
- Route tests use `@nuxt/test-utils/e2e` (`setup` with `dev: true`) and point `NUXT_JINKO_BASE_URL`
  at the local mock server in `test/utils/jinko-mock.ts`; Redis stays unset. Never call real Jinko or
  Upstash from tests.
- Assert the exact Jinko request payload and the normalized response. Use the mock override endpoint
  to stub upstream errors and malformed payloads.
- Add tests for a new route in the same change as the route.

## Caching and pagination

- Shared read routes cache with `cacheGet(key, schema)` / `cacheSet(key, value)` from
  `server/utils/cache.ts` — a `cacheGet` first, fetch on miss, `cacheSet` after. Values are stored as
  objects; `cacheGet` validates with `safeParse` and returns `null` on a miss or a mismatch.
- One TTL for every entry: 24 hours, owned by `cache.ts`. Services pass no TTL.
- Cache keys are readable and shared with the client where it needs them (`shared/utils/search-keys.ts`):
  - flight leg: `flightSearchKey(leg)` = `<origin>:<destination>:<departureDate>`
    (`BRU:JFK:2026-12-18`); `flightSearchLegs(request)` turns one-way, round trip, and multi-city
    requests into one-way legs, each searched and cached on its own;
  - hotel search: `hotelSearchKey(request)` = `<latitude>:<longitude>:<checkIn>:<checkOut>`;
  - hotel details: `hotels:details:<id>`.
- Pagination is server-side and complete: hotel search follows Jinko's opaque `nextHandle` and
  returns every hotel deduplicated in one response. No `offset`, `pageSize`, or `page` parameters on
  the server.
- Cache helpers stay best-effort: an empty Upstash URL or token means the request runs uncached,
  never fails.
- Never cache a write or a per-user response.

## OpenAPI metadata

- One bare `defineRouteMeta({ openAPI })` per route, auto-imported. **After** the handler, never before or mixed in.
- Include `description`, a realistic `requestBody` JSON Schema with an `example`, and `responses`.
  Set `tags` to the route domain (e.g. `hotels`).
- The argument must be a **static literal**: Nitro extracts it via AST. No calls (not even `z.toJSONSchema`), identifiers, spreads, or template composition.
- Path params are auto-detected only when you declare no `parameters`. Once you declare query params or headers, list path params too — Nitro replaces, not merges.

## Naming

- File name mirrors the route: `hotels/search.post.ts`, `hotels/[id].get.ts`,
  `flights/search.post.ts`.
- One handler per file; no catch-all proxy.
- Add endpoints only when a feature needs them.
