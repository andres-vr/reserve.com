# Nuxt / Vue rules

Nuxt 4 + Vue 3 + `@nuxt/ui`. Covers `app/`.

## Components and pages

- One component per file, PascalCase (`AppLogo.vue`); Nuxt auto-imports by name — no manual import.
- `<script setup lang="ts">`, typed `defineProps<{ ... }>()` / `defineEmits<{ ... }>()`.
- Components are presentational: no fetching or business logic in templates; data lives in composables.
- Prefer `@nuxt/ui` (`UButton`, `UCard`, `UInput`, …) over hand-rolled markup. Icons: Lucide only (see `AGENTS.md`). Country flags are the one exception: render them with `AppFlag` using the lowercase country code (`<AppFlag code="BE" />`). The SVGs are generated from `@iconify-json/flag` into the ignored `public/flags/` folder at Nuxt config load. Keep `fallbackToApi: false` so unknown icons still fail at build.
- Pages live in `app/pages/`: `index.vue`, `hotels/index.vue`, `hotels/[id].vue`, `flights/index.vue`, and `book.vue` (client-only traveler and contact draft; booking is not implemented and its continue button stays disabled). Layouts in `app/layouts/` via `definePageMeta({ layout: '...' })`. Middleware in `app/middleware/`, `.global.ts` for global; search criteria sync to the URL through `app/plugins/search-url.ts` and `app/utils/search-url.ts`.
- Static datasets (cities, countries, hotel chains, partners) live in `app/data/` and are auto-imported; never duplicate or inline them in components.
- SEO via `useSeoMeta` / `useHead`; never mutate `document` directly.
- Dates: `dayjs` first, `@internationalized/date` for date components (see `AGENTS.md`).

## Data fetching

- A composable (`app/composables/use*.ts`) owns all server data. Pages, layouts, and components call it; they keep only form state and presentation.
- **Pinia Colada is for data worth caching**: lists, details, anything keyed, shared, or revisited. Use `useQuery` (auto-imported by `@pinia/colada-nuxt`); it returns `data`, `status`, `asyncStatus`, `isLoading`, `refresh`, `refetch`.
- **`staleTime` is global**: 5 minutes, set once in root `colada.options.ts` `queryOptions`. Queries never set their own.
- **The hotel list is one query**: `/api/hotels/search` returns every hotel for the stay, and `useHotelSearch` filters, sorts, and pages it client-side (20 per page). No `useInfiniteQuery`, no server paging params, no upstream handles in the client.
- **`$fetch` is for one-off calls**: an action whose result is used immediately and where caching adds nothing. It still lives in a composable.
- **`useFetch` is only for SSR first-paint page data.**
- Rule of thumb: return to the view and expect the same data without refetching → Colada; response to one action → `$fetch`.
- Loading UI reads `isLoading`, never `status`. `status` is `'pending' | 'error' | 'success'`; `'pending'` means "no successful fetch yet" and stays pending on refetch, so it never drives a spinner.
- User-triggered queries start `enabled: false` and use `refetch()` in the submit handler (not `refresh()`, which can skip a fresh entry). Write the request to its `useState` before refetching.
- Request DTOs are built directly from the store, without zod: `flightSearchRequest(state)` and `hotelSearchRequest(state)` return `null` while the search is incomplete. The UI controls this data, so it is never parsed; the server validates the request.
- URL state uses vue-qs as a codec, not as a second state source: `searchQueryParsers` in `app/utils/search-url.ts` defines the search keys only (mode, dates, guests, city, flight route/legs/cabin; zod-validated values, dataset lookups for cities, airports and legs, defaults from `defaultSearchState()`). Filter, sort, and view state are never written to the URL and live in `useFiltersStore`. `app/middleware/search-url.global.ts` loads the URL into `useSearchStore` with `loadSearchQuery`; `app/plugins/search-url.ts` writes the store back with `serializeSearchQuery` on `/hotels` and `/flights`. Defaults never appear in the URL. Do not call `useQueryState` / `useQueryStates`; the store holds the state.
- Price filters are always set: `priceMin` / `priceMax` start at `ANY_PRICE` and the sliders keep them within the result bounds. `priceFilterActive(filters, bounds)` decides whether the filter narrows the results.
- Query keys reuse the server cache keys from `shared/utils/search-keys.ts`: `['flights', ...legKeys]` with `flightSearchKey`, `['hotels', hotelSearchKey(request)]`. Hotel details go through `hotelDetailsQuery` (`defineQueryOptions`).
- Never call external services from the client or expose server credentials.
- SSR is the default; guard browser APIs with `import.meta.client`.
- Shared state: Pinia setup stores in `app/stores/` return refs and hold one typed object each — `useSearchStore` (`SearchState`) for search criteria, `useFiltersStore` (`FilterState`) for page filter/sort/view state, `useCheckoutStore` (`CheckoutState`) for the client-only booking draft — or `useState` for simple request-scoped state.
- Flight search is one query for all legs; the response is a record keyed by leg key, read per leg with `legResult(leg)`. Passenger multiplication and the cabin class filter run client-side.

## Errors

- **Server:** base h3 only. A service adds `createError({ statusCode: 502 })` when an upstream call fails; h3 turns anything thrown into a response. No error-logger plugin, no `console.error`, no status map, no custom error shape.
- **Client:** one global Colada hook toasts, and queries opt in. The hook lives in `colada.options.ts` at the **repo root** (not `app/`) and returns early unless the query sets `meta: { errorToast: true }`.
- Toast copy is one simple line — "Something went wrong. Please try again." Never `error.message` (a `$fetch` message leaks the endpoint, e.g. `[POST] /api/hotels/search: 502 …`).
- Derive rendered state with `computed`; no `watch` just to mirror query state into refs. A `watch` that calls `refetch()` when the request payload changes is fine. No `useToast()` in composables, no `v-if="error"` in templates, no `console.*` in `app/`.
- Failures keep the last successful `data`, so results stay on screen during a failed refetch.
- `meta: { errorToast: true }` is for client-driven queries only: the toast queue is client state.

```ts
import { PiniaColadaQueryHooksPlugin } from '@pinia/colada'

const QUERY_STALE_TIME_MS = 5 * 60 * 1000

export default {
  queryOptions: {
    staleTime: QUERY_STALE_TIME_MS
  },
  plugins: [
    PiniaColadaQueryHooksPlugin({
      onError(_error, entry) {
        if (!entry.meta?.errorToast) {
          return
        }
        useToast().add({
          title: 'Request failed',
          description: 'Something went wrong. Please try again.',
          color: 'error',
          icon: 'i-lucide-circle-alert'
        })
      }
    })
  ]
}
```

## Validation

- `UForm` validates with the **same zod schema** as the API route; a server 400 means the schemas no longer match — a bug, not a UX branch.
- No per-field server errors, no extracting `data.issues`, no mapping `ZodError` into the form.
- If schemas diverge, fix the schema (one schema imported by both), not the error handling.

## Composables and utils

- `app/composables/use*.ts` must start with `use`; auto-imported.
- `app/utils/` — pure, auto-imported, no module-scope side effects.
- Never import a composable, `app/utils/`, or `server/utils/` member; auto-imported is the rule.

## Shapes

- Request/response shapes come from schemas and inferred types in `shared/types/<domain>.types.ts`; never re-declare a response type in a component.
- Keep money and dates as the API returns them; format only at the UI edge. Prices are USD: format them with `formatUsd` and convert flight minor units with `minorUnitsAmount` (`app/utils/money.ts`).
