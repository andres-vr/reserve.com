# AGENTS.md — instructions for AI agents working in this repo

Reserve is a Nuxt app for flight and hotel search, deployed to Cloudflare Workers. Search and pricing run through the Jinko API; booking is not implemented (the book page is a client-only draft with a disabled continue button). Shared caches use Upstash Redis over REST. D1, KV, and R2 bindings are added per feature as needed.

This file always applies. Topic files are lazy-loaded; **a loaded rule file is mandatory, not advice.**

| Topic               | File                        | Load when                                             |
| ------------------- | --------------------------- | ----------------------------------------------------- |
| Domain              | `rules/domain-rules.md`     | Hotels, flights, bookings, currency, occupancy, rates |
| TypeScript + zod    | `rules/typescript-rules.md` | Schemas, types, or any `shared/` code                 |
| API routes          | `rules/api-rules.md`        | `server/api/`, `server/services/`, Jinko calls        |
| Nuxt / Vue frontend | `rules/nuxt-rules.md`       | `app/`                                                |

All rule files live in `rules/` as `<topic>-rules.md`; no other rules folder or suffix.

## Workflow

- Work in the ticket's worktree/branch; run `git status --short --branch` first.
- One Linear ticket per short branch (`STAY-<n>-<slug>`).
- **Leave every change unstaged and uncommitted.** No `git add`, `commit`, `stash`, `reset`, `checkout -- .`, push, PR, tag, or Linear/Jira write unless the user asks. A finished task ends with ` M` / `??` entries, never `M `.
- No scaffolding files or endpoints "for later"; add them when a feature needs them.
- Commit messages are the subject line only — no body, no `Co-Authored-By`, no `Generated with` or any other trailer.

## Comments

- **No inline comments — ever.** No `//`, `/* */`, `<!-- -->`, JSDoc, `TODO`/`FIXME`, or commented-out code, in source, configs, or rule code blocks.
- If a comment feels needed, restructure: clearer names, smaller functions, extracted constants.
- Only exception: the user explicitly asks for that comment. Never keep one found in passing.

## Verify before finishing

Run and fix: `bun lint`, `bun format:check`, `bun typecheck`, and `bun test`. Red means not done.

## Secrets

- Server-only secrets declared in `runtimeConfig` and read via `useRuntimeConfig()` in `server/` code.
- Never log keys, print env values, or commit `.env`.
- Local env comes from `.env` (copy `.env.example`); production env comes from Cloudflare Worker vars/secrets.
- Today's runtime secrets: `jinkoApiKey` (`NUXT_JINKO_API_KEY`) and the optional `upstashRedisRestUrl` / `upstashRedisRestToken`.
- `NUXT_`-prefixed env vars override the matching runtime config keys.
- Secrets reach only server-side code under `server/`.
- Send each secret only to its own service; never forward it to docs, links, redirects, or another origin.

## Project structure

Keep this layout; no parallel folders. kebab-case modules (`hotels.types.ts`), PascalCase components (`AppLogo.vue`).

```text
server/api/         one file per route (hotels/search.post.ts, hotels/[id].get.ts)
server/services/    business logic and data access per domain: Jinko requests, pagination, Redis cache, workflows (flights, hotels; no route parsing or HTTP responses)
server/utils/       server-only helpers and clients (jinko.ts, cache.ts)
server/middleware/  server/plugins/  server/routes/   only when needed
shared/types/       <domain>.types.ts — zod schemas + z.infer aliases
shared/utils/       helpers used by client and server
app/                pages/ layouts/ components/ composables/ stores/ utils/ middleware/ plugins/
app/data/           static datasets (cities, countries, chains, partners), auto-imported
app/assets/css/     main.css (Tailwind entry)
colada.options.ts   global Pinia Colada staleTime and error-toast hook (repo root)
test/               backend route tests + local Jinko mock server
vitest.config.ts    Vitest config (@nuxt/test-utils e2e)
```

## Imports and exports

- Use the real auto-imports, never guessed. Auto-imported ⇒ **no import**; a redundant import is a mistake even when it compiles.
- Auto-imported: Nuxt/Vue built-ins (`ref`, `computed`, `useFetch`, `useState`, `defineEventHandler`, `readValidatedBody`, `defineRouteMeta`, `$fetch`, …), `@nuxt/ui` components, `shared/utils/`, `shared/types/`, `server/utils/`, `app/composables/` (`use*`), `app/utils/`, `app/data/`, and every colada composable (`useQuery`, `useMutation`, `defineQueryOptions`, `useQueryCache`).
- Zod schemas in `shared/types/` are not auto-imported; import from `#shared/types/<domain>.types` with named exports.
- Nuxt/Nitro file conventions require a default export: `server/api/*`, `server/middleware/*`, `server/plugins/*`, `app/plugins/*`, pages, layouts, components. Everything else (services, helpers, constants) uses named exports only.
- `import type` for type-only imports. Server code may use `~/`.
- Unsure whether something is auto-imported? Check `nuxt.config.ts` or neighbouring files in the same folder instead of guessing.

## Icons

- **Lucide only**: `i-lucide-*` names with `UIcon`. No component icon package, other collection, hand-written SVG, custom collection, or remote source.
- Country flags are the one exception: render them with `AppFlag` using the lowercase country code (`<AppFlag code="BE" />`). The SVGs are generated from `@iconify-json/flag` into the ignored `public/flags/` folder at Nuxt config load; never hard-code a flag for a value that has no country code.
- `fallbackToApi: false` is deliberate: unknown icons fail at build. Missing glyph → text label or nearest Lucide equivalent.

## Dates

- `dayjs` is the default for parsing, formatting, and general date utilities. `@internationalized/date` (`CalendarDate`, `parseDate`, `today`, `startOfMonth`, `.add()`, `.compare()`) is for Nuxt UI date components — `UCalendar` / `UInputDate` `modelValue` is a `CalendarDate` — and calendar arithmetic. Format a `CalendarDate` from `.toString()`. No `date-fns`, `moment`, or hand-rolled `Date` math.
- Dates cross the API/storage boundary as `YYYY-MM-DD` strings: `parseDate(value)` in, `.toString()` out; never `new Date(...).toISOString().slice(0, 10)` (shifts the day by time zone).

## Non-negotiables

- Flights and hotels are search-and-compare only; booking and checkout are not implemented (the continue button on `/book` stays disabled) — no payment data, card handling, or pricing logic in this app.
- Types are inferred from zod schemas, never duplicated. Keep schemas and inferred types together in one `shared/types/<domain>.types.ts` file per domain, mirroring the `server/api/` folders.
- camelCase keys everywhere in our code: schemas (including `Jinko*` upstream schemas), DTOs, cache entries, API responses, and templates. snake_case exists only on the wire to Jinko, converted in `server/utils/jinko.ts`.
- Every Jinko call goes through `server/services/*.service.ts` and then `server/utils/jinko.ts` (`jinkoPost` / `jinkoGet`); shared read routes cache through `cacheGet` / `cacheSet`, whose single 24-hour TTL lives in `server/utils/cache.ts`. No ad-hoc `fetch` to an upstream service and no direct Jinko calls from routes.
- Client data goes through a composable; pages never fetch. **Pinia Colada `useQuery` for anything cached/shared/refetchable; `$fetch` for one-off calls; `useFetch` only for SSR first-paint data.** The 5-minute `staleTime` is set once in `colada.options.ts`. Loading UI reads `isLoading`, never `status`.
- Client errors toast through the global colada `onError` hook in root `colada.options.ts`, opted in per query with `meta: { errorToast: true }`. No error branches in templates, no toasts from composables, no `console.*` in `app/`. Server errors are left to base h3.
- Routes validate with `getValidatedQuery` / `readValidatedBody` / `getValidatedRouterParams` + `Schema.parse`, and document themselves with a static `defineRouteMeta({ openAPI })` **after** the handler default export.
- External API calls and credentials stay in `server/`; nothing external in `app/` or `shared/`.
- Secrets server-side; Lucide-only icons plus `AppFlag` country flags; `dayjs` first, `@internationalized/date` for calendar UI.
- Leave changes unstaged: no `git add`, commit, push, PR, or Linear writes unless asked.

## Packages and scripts

**`package.json` is the source of truth for versions.** Read it before naming, pinning, or installing; never copy a version from a rule file, memory, or a spec. Install with `bun add <pkg>` / `bun add -d <pkg>`.

Scripts: `dev`, `build`, `preview`, `deploy`, `lint`, `format`, `format:check`, `typecheck`, `test`, `ci`. `ci` = lint + format:check + typecheck + test. Backend routes are covered in `test/server/api/` with test files mirroring the `server/api/` route paths using `@nuxt/test-utils/e2e`; tests run against the local mock Jinko server and never touch live services.
