import { z } from 'zod'

const nullableArray = <T extends z.ZodType>(schema: T) =>
  z
    .array(schema)
    .nullish()
    .transform((value) => value ?? [])

const IataCodeSchema = z.string().length(3)

export const JinkoFlightMoneySchema = z.object({
  amount: z.number().nullish(),
  value: z.number().nullish(),
  currency: z.string().nullish(),
  decimalPlaces: z.number().nullish(),
  display: z.string().nullish()
})
export type FlightMoney = z.infer<typeof JinkoFlightMoneySchema>

export const JinkoFlightEndpointSchema = z.object({
  code: z.string().nullish(),
  name: z.string().nullish()
})

export const JinkoFlightSegmentSchema = z.object({
  airline: z.string().nullish(),
  airlineName: z.string().nullish(),
  flightNumber: z.string().nullish(),
  aircraft: z.string().nullish(),
  aircraftName: z.string().nullish(),
  departureAirport: z.string().nullish(),
  departureAirportName: z.string().nullish(),
  departureCity: z.string().nullish(),
  departureTime: z.string().nullish(),
  arrivalAirport: z.string().nullish(),
  arrivalAirportName: z.string().nullish(),
  arrivalCity: z.string().nullish(),
  arrivalTime: z.string().nullish(),
  durationMinutes: z.number().nullish(),
  operatingCarrier: z.string().nullish(),
  layoverMinutes: z.number().nullish()
})

export const JinkoFlightLegSchema = z.object({
  sliceId: z.string().nullish(),
  origin: z.string().nullish(),
  destination: z.string().nullish(),
  departureDatetime: z.string().nullish(),
  arrivalDatetime: z.string().nullish(),
  durationMinutes: z.number().nullish(),
  airline: z.string().nullish(),
  airlineName: z.string().nullish(),
  stops: z.number().nullish(),
  segments: nullableArray(JinkoFlightSegmentSchema)
})
export type FlightLeg = z.infer<typeof JinkoFlightLegSchema>

export const JinkoFlightBaggageSchema = z.object({
  pieces: z.number().nullish(),
  weight: z.number().nullish(),
  weightUnit: z.string().nullish(),
  dimensions: z.string().nullish(),
  description: z.string().nullish()
})

export const JinkoFlightFareSchema = z.object({
  tripItemToken: z.string().nullish(),
  searchedAt: z.string().nullish(),
  expiresAt: z.string().nullish(),
  cabinClass: z.string().nullish(),
  brandName: z.string().nullish(),
  totalPrice: JinkoFlightMoneySchema.nullish(),
  pricePerPerson: JinkoFlightMoneySchema.nullish(),
  includedBaggage: JinkoFlightBaggageSchema.nullish(),
  carryOnBaggage: JinkoFlightBaggageSchema.nullish(),
  isChangeable: z.boolean().nullish(),
  isRefundable: z.boolean().nullish(),
  refundPolicy: z.string().nullish(),
  changePolicy: z.string().nullish(),
  checkedBagIncluded: z.boolean().nullish()
})
export type FlightFare = z.infer<typeof JinkoFlightFareSchema>

export const JinkoFlightOfferSchema = z.object({
  offerId: z.string(),
  origin: JinkoFlightEndpointSchema.nullish(),
  destination: JinkoFlightEndpointSchema.nullish(),
  isRoundTrip: z.boolean().nullish(),
  totalDurationMinutes: z.number().nullish(),
  outbound: JinkoFlightLegSchema.nullish(),
  inbound: JinkoFlightLegSchema.nullish(),
  fares: nullableArray(JinkoFlightFareSchema)
})
export type FlightOffer = z.infer<typeof JinkoFlightOfferSchema>

export const JinkoFlightSearchRequestSchema = z.object({
  origin: IataCodeSchema,
  destination: IataCodeSchema,
  departureDate: z.iso.date(),
  tripType: z.literal('oneway'),
  adults: z.literal(1),
  children: z.literal(0),
  currency: z.literal('USD'),
  limit: z.number().int().min(1).max(100)
})
export type JinkoFlightSearchRequest = z.infer<typeof JinkoFlightSearchRequestSchema>

export const JinkoFlightSearchResponseSchema = z.object({
  offers: nullableArray(JinkoFlightOfferSchema),
  result: z.string().nullish(),
  instruction: z.string().nullish(),
  emptyReason: z.string().nullish()
})
export type JinkoFlightSearchResponse = z.infer<typeof JinkoFlightSearchResponseSchema>

export const FlightCabinClassSchema = z.enum(['economy', 'premium_economy', 'business', 'first'])
export type FlightCabinClass = z.infer<typeof FlightCabinClassSchema>

export const FlightSearchLegSchema = z.object({
  origin: IataCodeSchema,
  destination: IataCodeSchema,
  departureDate: z.iso.date()
})
export type FlightSearchLeg = z.infer<typeof FlightSearchLegSchema>

export const FlightOnewaySearchSchema = FlightSearchLegSchema.extend({
  trip: z.literal('oneway')
})

export const FlightRoundtripSearchSchema = FlightSearchLegSchema.extend({
  trip: z.literal('roundtrip'),
  returnDate: z.iso.date()
})

export const FlightMulticitySearchSchema = z.object({
  trip: z.literal('multicity'),
  legs: z.array(FlightSearchLegSchema).min(2).max(6)
})

export const FlightSearchRequestSchema = z
  .discriminatedUnion('trip', [FlightOnewaySearchSchema, FlightRoundtripSearchSchema, FlightMulticitySearchSchema])
  .refine(
    (request) => request.trip !== 'roundtrip' || request.returnDate > request.departureDate,
    'returnDate must be after departureDate'
  )
  .refine((request) => {
    if (request.trip !== 'multicity') {
      return true
    }
    return request.legs.every((leg, index) => {
      const previous = request.legs[index - 1]
      return previous == null || previous.departureDate < leg.departureDate
    })
  }, 'multicity departure dates must be in order')
export type FlightSearchRequest = z.infer<typeof FlightSearchRequestSchema>

export const FlightSearchResponseSchema = z.record(z.string(), JinkoFlightSearchResponseSchema)
export type FlightSearchResponse = z.infer<typeof FlightSearchResponseSchema>

export const FlightSearchFiltersSchema = z.object({
  priceMin: z.number().min(0),
  priceMax: z.number().min(0),
  departureMin: z.number().int().min(0).max(1439).optional(),
  departureMax: z.number().int().min(0).max(1439).optional(),
  arrivalMin: z.number().int().min(0).max(1439).optional(),
  arrivalMax: z.number().int().min(0).max(1439).optional(),
  maxStops: z.number().int().min(0).optional()
})
export type FlightSearchFilters = z.infer<typeof FlightSearchFiltersSchema>
