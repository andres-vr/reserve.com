# Domain rules

Covers hotels, flights, and bookings. All inventory and pricing come from the Jinko API; booking is
not implemented.

## Dates, values, and tokens

- Dates are `YYYY-MM-DD` strings at every API and storage boundary. Never invent another format.
- Display dates in US notation (`MMM D`, `MMMM YY`, `ddd, MMM D`, `MMM D, h:mm A`).
- `dayjs` is the default for parsing, formatting, and day math. Use `@internationalized/date`
  (`CalendarDate`, `parseDate`, `today`, `startOfMonth`) where Nuxt UI date components need it —
  `UCalendar` / `UInputDate` `modelValue` is a `CalendarDate`, not a `Date` and not a string — and
  for calendar arithmetic. No `date-fns` / `moment`, no hand-rolled day arithmetic.
- Format a `CalendarDate` from `.toString()`.
- Convert at the boundary: `parseDate(value)` in, `calendarDate.toString()` out. Never
  `new Date(...).toISOString().slice(0, 10)` (shifts the day).
- IATA airport/city codes, country codes, and guest counts pass through unchanged — no normalising,
  mapping, or defaulting. IATA codes stay uppercase.
- Guest counts are explicit (`adults` + `children`) in the search store. Jinko is never called per
  guest count: flights are priced for one adult and hotels for a fixed 2 adults.
- Everything is USD with 2 fraction digits. Flight money `value` is minor units
  (`minorUnitsAmount(value)` = `value / 100`); hotel offer `totalAmount` is major units. Format every
  price with the one shared `formatUsd` (`app/utils/money.ts`), only where it is displayed.
- Offer ids, `tripItemToken`, `nextHandle`, and pagination tokens are opaque strings: never parse,
  trim, sort, or rebuild them.
- Search prices are observations, not reservations or guaranteed availability.

## Hotels

- Hotel search runs for the selected city (the full `City` lives in the search store) and stay dates
  with a fixed occupancy of 2 adults. Jinko gets the city name, country code, and timezone; the
  cache key uses the city's coordinates, and guests are not part of it
  (`latitude:longitude:checkIn:checkOut`).
- The server follows Jinko's `nextHandle`, caches each page, and returns up to 50 hotels for the
  stay in one deduplicated response; filters, sorting, and pagination (20 per page) run client-side
  over that list. Property details are fetched per hotel on demand, never for the whole list up
  front.
- A hotel result carries rooms and offers. Keep every offer's `tripItemToken` intact and never derive
  a token from ids.
- Hotel detail and review calls are separate: reviews are optional and a failed review call returns
  `reviews: null` instead of failing the detail page.

## Flights

- The request is a discriminated union on `trip`: `oneway` (`origin`, `destination`,
  `departureDate`), `roundtrip` (plus `returnDate > departureDate`), and `multicity` (2–6 `legs`).
- `flightSearchLegs(request)` turns every request into one-way legs (round trip = outbound + return
  leg). Each leg is searched and cached separately under `origin:destination:departureDate`, and
  results are combined in the client; never send an itinerary request Jinko does not support.
- Jinko is always called for one adult in USD; multiplying by passengers is frontend work.
- Cabin class is a client-side filter; it is never sent to Jinko.
- Fares with a `tripItemToken` are the selectable ones; offers without one are informational.

## Bookings

- Booking and checkout are not implemented. `/book` keeps the picked fares, travelers, and contact
  in the client-only `useCheckoutStore` draft, and its continue button is always disabled.
- Travelers are explicit input. Never invent names, dates of birth, or traveler types.
- The app never collects, logs, or stores card data.

## Secrets

- Credentials for external services are server-only, declared in `runtimeConfig`, and read via
  `useRuntimeConfig()` in `server/` code. `NUXT_`-prefixed env vars override the matching runtime
  config keys at runtime.
- Secrets never reach the client bundle, logs, error messages, or fixtures.
- Implement and test integrations without requiring live credentials. Never ask the user to paste
  a secret into chat; check only that the configured env var exists without printing its value.
- Send each credential only to its own service; never forward it to documentation, links,
  redirects, or another origin.
- `.env` is gitignored; add only placeholders to example configuration.
