# Travel-site

Flights and hotel search, built with Nuxt 4. Search and pricing come from the Jinko travel API.
Booking is not implemented: the book page keeps a client-only traveler and contact draft and its
continue button stays disabled.

## Quick start

```bash
bun install
cp .env.example .env
bun dev
```

Fill `NUXT_JINKO_API_KEY` in `.env` for live search, plus the optional Upstash Redis credentials for
caching (see [Environment and secrets](#environment-and-secrets)). Dev opens `/docs` for the
generated API reference.

## Project structure

```text
app/                          # Nuxt 4 frontend
  app.vue / error.vue         # entry and error page
  pages/                      # index, hotels, hotels/[id], flights, book
  components/                 # PascalCase components auto-imported by name
  composables/                # use* composables, auto-imported
  data/                       # static datasets (cities, countries, chains, partners), auto-imported
  stores/                     # Pinia state: search criteria and checkout draft
  utils/ middleware/ plugins/
  assets/css/main.css         # Tailwind entry
server/
  api/                        # controllers: one file per route, validate + delegate
  services/                   # business logic and data access per domain (flights, hotels)
  utils/                      # Jinko client and Upstash cache helpers
  middleware/ plugins/ routes/   # only when a feature needs them
shared/
  types/<domain>.types.ts     # zod schemas and inferred types
  utils/                      # helpers auto-imported on client and server (search keys, key casing)
colada.options.ts             # global Pinia Colada staleTime and error-toast hook
nuxt.config.ts                # runtime config, Scalar docs, icons, Cloudflare preset
test/
  server/api/                 # route tests mirroring the server/api route files
  utils/api.ts                # shared route test helpers
  utils/jinko-mock.ts         # local Jinko mock server (started by global setup)
  setup/jinko-mock.ts         # Vitest global setup/teardown
vitest.config.ts              # Vitest config for @nuxt/test-utils e2e route tests
rules/                        # topic rule files for agents and contributors
```

Endpoints are added one feature at a time.

### Architecture

The layers follow Nuxt conventions rather than a separate Express/Next split:

- `app/pages` and `app/components` — UI only; no fetching or business logic.
- `app/composables` — frontend services: Pinia Colada queries per domain over typed `$fetch` calls.
- `server/api` — controllers: one file per route, validates input and delegates to a service.
- `server/services` — business workflows and data access per domain: Jinko requests, pagination,
  and Redis cache reads and writes.
- `shared/types` — zod schemas and inferred types used by both client and server.

## Testing

`bun run test` runs the backend route tests in `test/server/api/` with
`@nuxt/test-utils/e2e`. Test files mirror the route files they cover (for example
`server/api/hotels/search.post.ts` is tested in `test/server/api/hotels/search.post.spec.ts`).
A global setup starts a local mock Jinko server on `127.0.0.1:43917`; the tests point
`NUXT_JINKO_BASE_URL` at it and disable Redis, so no live credentials are needed and no request
reaches the real Jinko or Upstash. The mock records every upstream request so tests assert the exact
Jinko payloads, pagination handles, validation errors, and 502 error mapping. Every new route in
`server/api/` gets a test file mirroring its path covering its success path, validation failure, and
upstream failure.

## Jinko API

Every upstream call goes through a domain service in `server/services/` and then
`server/utils/jinko.ts` (`jinkoPost(event, path, body, schema, label)` /
`jinkoGet(event, path, schema, label)`), which signs requests with `X-API-Key` from runtime config.
The sandbox base URL is `https://api.sandbox.gojinko.com`; nothing outside `server/` talks to Jinko.

| Local route                | Jinko endpoint                                              |
| -------------------------- | ----------------------------------------------------------- |
| `POST /api/flights/search` | `POST /v1/flight_search` (once per leg)                     |
| `POST /api/hotels/search`  | `POST /v1/hotel_search` (follows `next_handle`)             |
| `GET /api/hotels/[id]`     | `GET /v1/hotel_details/{id}` + `GET /v1/hotel_reviews/{id}` |

Our code is camelCase end to end; snake_case only exists on the wire. `jinko.ts` converts request
bodies with `snakeKeys` and responses with `camelKeys` (`shared/utils/key-case.ts`), then validates
the response with `schema.safeParse`. Failures become `502`s: an unreachable upstream is
`<label> could not be reached`, a non-ok status is `<label> request failed: <upstream message>`
(parsed with `JinkoErrorSchema`), and an invalid payload is
`<label> returned an unexpected response: ...`.

- Flight search sends one one-way request per leg, always priced for one adult in USD; multiplying by
  passengers happens in the frontend. The response is a record keyed by leg key.
- Hotel search uses the selected city with a fixed occupancy of 2 adults, follows `next_handle`
  server-side, caches each page, and returns at most 50 hotels in one deduplicated response.
- Hotel details fetch details and reviews in parallel; a failed reviews call returns `reviews: null`.

Everything is USD with 2 fraction digits. Flight money `value` is minor units; hotel offer
`totalAmount` is major units. The frontend formats both with `formatUsd` and converts minor units
with `minorUnitsAmount` (`app/utils/money.ts`).

### Caching

`server/utils/cache.ts` wraps Upstash Redis over REST with `cacheGet(key, schema)` and
`cacheSet(key, value)`. Values are stored as objects; reads are validated with `safeParse`, so a miss
or a shape mismatch returns `null`. One TTL of 24 hours applies to every entry and lives in the cache
util, not in services. Keys are readable:

| Data          | Key                                   | Example                                  |
| ------------- | ------------------------------------- | ---------------------------------------- |
| Flight leg    | `origin:destination:departureDate`    | `BRU:JFK:2026-12-18`                     |
| Hotel search  | `latitude:longitude:checkIn:checkOut` | `50.85045:4.34878:2026-12-18:2026-12-19` |
| Hotel details | `hotels:details:<id>`                 | `hotels:details:12345`                   |

Each flight leg is cached on its own, so a round trip reuses the one-way entries of its legs. The
cache is best-effort and skipped when the Upstash URL or token is empty. On the client, Pinia Colada
uses one global `staleTime` of 5 minutes from `colada.options.ts`.

### Booking

Booking and checkout are not implemented. `/book` holds the picked fares, travelers, and contact in
`useCheckoutStore` on the client only, and its continue button is always disabled. There are no
booking routes, and the app never collects or stores card data.

## Conventions

### Domain

- Dates cross the API/storage boundary as `YYYY-MM-DD` strings: `parseDate(value)` in,
  `.toString()` out. Never derive a date from `new Date(...).toISOString().slice(0, 10)` — it shifts
  the day across time zones.
- `dayjs` is the default for parsing, formatting, and day math. `@internationalized/date`
  (`CalendarDate`, `parseDate`, `today`, `startOfMonth`) is for Nuxt UI date components — `UCalendar`
  / `UInputDate` `modelValue` is a `CalendarDate` — and calendar arithmetic.
- IATA codes, country codes, and guest counts pass through unchanged — do not normalise, map, or
  default them.
- Guest counts, children counts, and date ranges are explicit inputs; never silently choose them for
  the user.
- Offer ids, `tripItemToken`, `nextHandle`, and page tokens are opaque strings: never parse, trim,
  sort, or rebuild them.
- Hotel search returns up to 50 hotels for the stay; filters, sorting, and pagination (20 per page)
  run client-side over that list.
- Flight searches run one one-way search per leg (round trip = outbound + return leg) and combine
  results client-side. Cabin class is a client-side filter.
- Search prices are observations, not reservations or guaranteed availability.
- Workflows and upstream data access run in `server/services/`; routes stay thin controllers.

### Types and schemas

- Keep each domain's zod schemas and inferred types together in
  `shared/types/<domain>.types.ts`; never create standalone schema files or duplicate types.
- Every schema, DTO, cache entry, and API response uses camelCase keys, including the `Jinko*`
  upstream schemas.
- Derive schemas from schemas: `BaseSchema.extend({ … })`, `.pick({ … })`, `.omit({ … })`.
  Never re-declare a base shape field by field.
- Zod v4 (`import { z } from 'zod'`): `z.iso.date()`, `z.coerce.*`, discriminated unions.
- zod validates untrusted data only: `safeParse` for upstream payloads, cache reads, and URL parsing; never on
  state the UI builds or controls (request DTOs, filters); routes use
  `Schema.parse`.
- No `superRefine`: one `.refine((val) => boolean, 'message')` per cross-field rule, and
  multi-error logic belongs in the service layer.

### API routes

- File name mirrors the HTTP route: `hotels/search.post.ts`, `hotels/[id].get.ts`.
- Validate with the h3 helpers and `Schema.parse` (not the schema object, not `safeParse`),
  so h3 turns the `ZodError` into a 400 automatically:

```ts
const request = await readValidatedBody(event, HotelSearchRequestSchema.parse)
```

- Delegate to a service; keep handlers thin.
- Upstream failures map to `createError({ statusCode: 502 })` with the upstream error message. Never
  forward the upstream payload, key, or stack.
- Rethrow H3 errors untouched instead of wrapping them into a `500`.
- Document every route with one bare, static `defineRouteMeta({ openAPI })` (no import):
  `description`, domain `tags`, `requestBody` JSON Schema + `example`, `responses`.
  Nitro extracts it via AST, so no function calls, identifiers, or spreads. When you
  declare `parameters`, include the path params yourself.

### Frontend

- Nuxt 4 + Vue 3 (`<script setup lang="ts">`, typed `defineProps` / `defineEmits`), with
  `@nuxt/ui` components preferred over hand-rolled markup.
- A composable owns server data; pages never fetch. Use Pinia Colada `useQuery` for data worth
  caching and `$fetch` for one-off calls. `useFetch` is only for SSR first-paint data. `staleTime`
  is set once in `colada.options.ts`; queries don't set their own.
- Pinia setup stores hold one typed object each: `useSearchStore` (`SearchState`),
  `useFiltersStore` (`FilterState`) and `useCheckoutStore` (`CheckoutState`). URL state is limited
  to search criteria; filters, sort, and view stay in the filter store.
- Never call external services from the client and never expose server keys.
- Icons are Lucide only (`i-lucide-*` names with `UIcon`). No other icon collection,
  no hand-written SVG. `fallbackToApi` stays off so unknown icons fail at build.
  The one exception is country flags: render them with `AppFlag` using the lowercase country code
  (`<AppFlag code="BE" />`). The SVGs are generated from `@iconify-json/flag` into the ignored
  `public/flags/` folder at Nuxt config load.

### Imports and exports

- `shared/utils/`, `shared/types/`, `server/utils/`, `app/composables/`, `app/utils/`, and
  `app/data/` are auto-imported and export named members — do not import them manually.
- Type aliases from `shared/types/` are auto-imported. Import zod schema values explicitly from
  `#shared/types/<domain>.types`.
- Nuxt/Nitro file conventions require a default export (`server/api/*`, middleware,
  plugins, pages, layouts, components). Everything else (services, helpers) uses named
  exports.
- `~/` is server-only.

## Environment and secrets

Local values live in `.env` (gitignored, created from `.env.example`); production values are
Cloudflare Worker vars/secrets. Both reach server code through Nitro runtime config.

| Variable                        | Purpose                                     |
| ------------------------------- | ------------------------------------------- |
| `NUXT_JINKO_API_KEY`            | Jinko API key, sent as `X-API-Key`          |
| `NUXT_JINKO_BASE_URL`           | Optional Jinko API base URL override        |
| `NUXT_UPSTASH_REDIS_REST_URL`   | Optional Upstash Redis REST URL for caching |
| `NUXT_UPSTASH_REDIS_REST_TOKEN` | Optional Upstash Redis REST token           |

- Secrets are declared in `runtimeConfig` and read via `useRuntimeConfig(event)` in `server/` code.
- `NUXT_`-prefixed env vars override the matching runtime config keys at runtime.
- Values set in Cloudflare Workers Builds are read by `nuxt.config.ts` at build time and captured in
  the server bundle; Worker runtime vars override them per request.
- Never log keys, print env values, or commit `.env`.
- Keys reach only server-side code under `server/`.
- Send each key only to its own service origin; never forward it to docs, links, redirects, or
  another origin.

## Deployment

The app builds with Nitro's `cloudflare_module` preset and generates `.output/server/wrangler.json`.
It runs on Cloudflare Workers. Shared caches use Upstash Redis over REST; no D1, KV, or R2 bindings
are configured today. `bun preview` builds and starts a local Wrangler dev server for the Worker;
`bun deploy` builds and deploys to production.

```bash
bun run build
bun preview
bun deploy
```

For Cloudflare Workers Builds, connect the repository and use:

- Build command: `bun run build`
- Deploy command: `bunx wrangler deploy`
- Non-production branch deploy command: `bunx wrangler versions upload`

Nitro writes `.wrangler/deploy/config.json`, which redirects Wrangler to
`.output/server/wrangler.json`, so Wrangler runs from the repository root. Non-production branches
get preview URLs.

CI runs lint, format, typecheck, tests, build, and Lighthouse on every push (`.github/workflows/ci.yml`).

## Commands

| Command            | Purpose                                                     |
| ------------------ | ----------------------------------------------------------- |
| `bun dev`          | Nuxt dev server, opens `/docs`                              |
| `bun run build`    | production Cloudflare Worker build                          |
| `bun preview`      | build + local Wrangler preview                              |
| `bun deploy`       | build + production deploy                                   |
| `bun lint`         | oxlint                                                      |
| `bun format`       | `oxfmt .`                                                   |
| `bun format:check` | `oxfmt --check .`                                           |
| `bun typecheck`    | `nuxt typecheck`                                            |
| `bun test`         | backend route tests (Vitest + @nuxt/test-utils, mock Jinko) |
| `bun run ci`       | lint + format:check + typecheck + test                      |

Before finishing a ticket: `bun lint`, `bun format:check`, `bun typecheck`, and `bun test` must all
be green.

## Agent and contributor rules

`AGENTS.md` holds the base rules and applies always. Topic rules are lazy-loaded from
`rules/` and are mandatory once loaded:

| Topic               | File                        | Load when                                                     |
| ------------------- | --------------------------- | ------------------------------------------------------------- |
| Domain              | `rules/domain-rules.md`     | Hotels, flights, bookings, currency, occupancy                |
| TypeScript + zod    | `rules/typescript-rules.md` | Schemas, types, or any `shared/` code                         |
| API routes          | `rules/api-rules.md`        | Anything under `server/api/`, `server/services/`, Jinko calls |
| Nuxt / Vue frontend | `rules/nuxt-rules.md`       | Anything under `app/`                                         |

Work happens in one Linear ticket per short branch (`STAY-<n>-<slug>`), and changes stay
unstaged unless a commit, push, or PR is explicitly requested.
