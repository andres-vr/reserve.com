# TypeScript rules

## Schemas and types share one file

- Never create standalone schema files or hand-write a type that mirrors a schema.
- Keep each domain's zod schemas and their inferred type aliases together in `shared/types/<domain>.types.ts`.

```ts
import { z } from 'zod'

export const RateSearchSchema = z.object({
  hotelIds: z.array(z.string()),
  checkIn: z.iso.date(),
  checkOut: z.iso.date()
})
export type RateSearch = z.infer<typeof RateSearchSchema>
```

- No hand-written shared type bag for API shapes. If two places need a type that crosses the API, define its schema and inferred type together.
- Declare base schemas before derived schemas and type aliases; never reference something declared below.
- Mirror `server/api/`: `server/api/hotels/*` uses `shared/types/hotels.types.ts`;
  `server/api/flights/*` uses `flights.types.ts`. `jinko.types.ts` holds the shared upstream
  `JinkoErrorSchema`.
- Client-only state that never crosses the API boundary has its own file:
  `search.types.ts` (`SearchStateSchema` for `useSearchStore`, `FilterStateSchema` for `useFiltersStore`, `SearchQueryValueSchema` for the URL value parsers)
  and `booking.types.ts` (`CheckoutStateSchema` for the `useCheckoutStore` draft). Add API shapes to
  the domain file instead.
- Every key is camelCase, including the `Jinko*` upstream schemas; `server/utils/jinko.ts` converts
  to and from snake_case on the wire. Never declare a snake_case key.
- Unstable upstream arrays normalize once in the domain file with the local `nullableArray(...)`
  helper; never scatter `?? []` through services or components.
- No `index.ts`, barrel, extra folder, or per-route schema duplicating a domain schema.
- No comments or section banners — blank lines and names separate groups.

## Derive, don't re-declare

Use `Base.extend({ ... })`, `Base.pick({ a: true, b: true })`, `Base.omit({ b: true })`. A route schema is always a pick/omit/extend of the domain schema in the same file. Pick the minimum; never widen an input "just in case".

```ts
export const RateSearchQuerySchema = RateSearchSchema.pick({ hotelIds: true, checkIn: true, checkOut: true })
export const RateSearchBodySchema = RateSearchSchema.omit({ hotelIds: true })
```

## Zod v4

`import { z } from 'zod'`. Use `z.iso.date()`, `z.iso.datetime()`, `z.coerce.*` for query/param strings, `z.enum([...])`, discriminated unions. No manual transform where `z.coerce` fits.

## Validation

- h3 validates: `getValidatedQuery` / `readValidatedBody` / `getValidatedRouterParams`; a thrown `ZodError` becomes a 400.
- Routes pass `Schema.parse`. Never `safeParse` in a route (it returns a `{ success, data }` wrapper that h3 treats as data). No manual `typeof` guards after validation.
- Parse only untrusted data. `safeParse` is for values that may not match and must not throw a `ZodError`: upstream payloads (`server/utils/jinko.ts`), cache reads (`cacheGet`), and URL parsing. A failed parse becomes `null` or a `502`.
- Never parse data the UI builds or controls (request DTOs, filters, store state); construct it directly and let the UI controls keep it valid. Schemas still define its types.
- The parsed value is already inferred from its schema — never cast or re-annotate.

## Refinements

- One `.refine((val) => boolean, 'message')` per cross-field rule.
- No `superRefine`, no `ctx.addIssue`. Multi-error logic belongs in the service: throw a typed error with a specific code.

## Imports and style

- `import type` for type-only imports (`verbatimModuleSyntax`).
- Server code may use `~/`.
- Server utilities are server-only and auto-imported in server code; never import them in `shared/` or `app/`.
- oxfmt: no semicolons, single quotes, no trailing commas, 120 columns, indented Vue `<script>` / `<style>`. `bun format`.
- `oxlint` with vue, typescript, unicorn, oxc, and import plugins. `bun lint`.
- Small typed functions over `any`; check for `null` instead of using `!`.
- Never use `satisfies`; type the value or its variable instead.
