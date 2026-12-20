import { z } from 'zod'

const nullableArray = <T extends z.ZodType>(schema: T) =>
  z
    .array(schema)
    .nullish()
    .transform((value) => value ?? [])

export const JinkoHotelBedSchema = z.object({
  bedType: z.string(),
  count: z.number()
})

export const JinkoHotelRoomSchema = z.object({
  roomId: z.string(),
  roomName: z.string(),
  description: z.string().nullish(),
  requestedOccupancy: z.number().nullish(),
  maxOccupancy: z.number().nullish(),
  roomCapacity: z.number().nullish(),
  beds: nullableArray(JinkoHotelBedSchema),
  amenities: nullableArray(z.string())
})

export const JinkoHotelMoneySchema = z.object({
  value: z.number(),
  currency: z.string(),
  decimalPlaces: z.number(),
  display: z.string().optional()
})

export const JinkoHotelTaxSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  display: z.string().optional(),
  included: z.boolean().optional(),
  amountMoney: JinkoHotelMoneySchema.nullish()
})
export type HotelTax = z.infer<typeof JinkoHotelTaxSchema>

export const JinkoHotelRoomRateSchema = z.object({
  roomId: z.string(),
  roomName: z.string(),
  boardType: z.string().nullish(),
  isRefundable: z.boolean().nullish()
})

export const JinkoHotelOfferSchema = z.object({
  offerId: z.string(),
  tripItemToken: z.string().nullish(),
  boardType: z.string().nullish(),
  boardName: z.string().nullish(),
  totalAmount: z.number().nullish(),
  currency: z.string().nullish(),
  totalAmountDisplay: z.string().nullish(),
  isRefundable: z.boolean().nullish(),
  totalAmountMoney: JinkoHotelMoneySchema.nullish(),
  taxesBreakdown: nullableArray(JinkoHotelTaxSchema),
  paymentTypes: nullableArray(z.string()),
  roomRates: nullableArray(JinkoHotelRoomRateSchema)
})
export type HotelOffer = z.infer<typeof JinkoHotelOfferSchema>

export const JinkoHotelSchema = z.object({
  hotelId: z.string(),
  hotelRef: z.string().nullish(),
  name: z.string(),
  lodgingType: z.string().nullish(),
  address: z.string().nullish(),
  city: z.string().nullish(),
  country: z.string().nullish(),
  starRating: z.number().nullish(),
  rating: z.number().nullish(),
  reviewCount: z.number().nullish(),
  mainPhoto: z.string().nullish(),
  thumbnail: z.string().nullish(),
  images: nullableArray(z.string()),
  latitude: z.number().nullish(),
  longitude: z.number().nullish(),
  distanceKm: z.number().nullish(),
  rooms: nullableArray(JinkoHotelRoomSchema),
  offers: nullableArray(JinkoHotelOfferSchema)
})
export type Hotel = z.infer<typeof JinkoHotelSchema>

export const JinkoHotelOccupancySchema = z.object({
  adults: z.number().int().min(1),
  childrenAges: z.array(z.number().int().min(0).max(17))
})

export const JinkoHotelSearchRequestSchema = z.object({
  cityName: z.string(),
  countryCode: z.string(),
  checkin: z.iso.date(),
  checkout: z.iso.date(),
  timezone: z.string(),
  occupancies: z.array(JinkoHotelOccupancySchema),
  sortBy: z.literal('recommended'),
  maxResults: z.number().int().min(1).max(200)
})
export type JinkoHotelSearchRequest = z.infer<typeof JinkoHotelSearchRequestSchema>

export const JinkoHotelNextPageRequestSchema = z.object({
  nextHandle: z.string()
})
export type JinkoHotelNextPageRequest = z.infer<typeof JinkoHotelNextPageRequestSchema>

export const JinkoHotelSearchResponseSchema = z.object({
  hotels: nullableArray(JinkoHotelSchema),
  hasMore: z.boolean().nullish(),
  nextHandle: z.string().nullish()
})
export type JinkoHotelSearchResponse = z.infer<typeof JinkoHotelSearchResponseSchema>

export const HotelSearchSortSchema = z.enum(['recommended', 'lowest'])
export type HotelSearchSort = z.infer<typeof HotelSearchSortSchema>

export const HotelPropertyTypeSchema = z.enum(['hotel', 'hostel'])
export type HotelPropertyType = z.infer<typeof HotelPropertyTypeSchema>

export const HotelSearchFiltersSchema = z.object({
  priceMin: z.number().min(0),
  priceMax: z.number().min(0),
  minRating: z.number().min(0).max(10).optional(),
  chains: z.array(z.string().min(1)),
  types: z.array(HotelPropertyTypeSchema)
})
export type HotelSearchFilters = z.infer<typeof HotelSearchFiltersSchema>

export const HotelSearchKeySchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  checkIn: z.iso.date(),
  checkOut: z.iso.date(),
  adults: z.number().int().min(1),
  childrenAges: z.array(z.number().int().min(0).max(17))
})
export type HotelSearchKey = z.infer<typeof HotelSearchKeySchema>

export const HotelSearchRequestSchema = HotelSearchKeySchema.extend({
  cityName: z.string().min(1),
  countryCode: z.string().length(2),
  timezone: z.string().min(1)
}).refine((request) => request.checkOut > request.checkIn, 'checkOut must be after checkIn')
export type HotelSearchRequest = z.infer<typeof HotelSearchRequestSchema>

export const HotelSearchResponseSchema = JinkoHotelSearchResponseSchema.pick({
  hotels: true
})
export type HotelSearchResponse = z.infer<typeof HotelSearchResponseSchema>

export const JinkoHotelFacilitySchema = z.object({
  id: z.number(),
  label: z.string()
})

export const JinkoHotelPolicySchema = z.object({
  name: z.string().nullish(),
  description: z.string().nullish(),
  policyType: z.string().nullish(),
  childAllowed: z.boolean().nullish(),
  petsAllowed: z.boolean().nullish()
})
export type HotelPolicy = z.infer<typeof JinkoHotelPolicySchema>

export const JinkoHotelCoordinatesSchema = z.object({
  latitude: z.number().nullish(),
  longitude: z.number().nullish()
})

export const JinkoHotelDetailsRoomSchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  description: z.string().nullish(),
  amenities: nullableArray(z.string()),
  bedTypes: nullableArray(z.string()),
  maxOccupancy: z.number().nullish(),
  maxAdults: z.number().nullish(),
  maxChildren: z.number().nullish(),
  sizeSqm: z.number().nullish(),
  views: nullableArray(z.string())
})

export const JinkoHotelDetailsSchema = z.object({
  id: z.string(),
  name: z.string(),
  lodgingType: z.string().nullish(),
  description: z.string().nullish(),
  starRating: z.number().nullish(),
  rating: z.number().nullish(),
  reviewCount: z.number().nullish(),
  address: z.string().nullish(),
  city: z.string().nullish(),
  countryCode: z.string().nullish(),
  phone: z.string().nullish(),
  mainPhotoUrl: z.string().nullish(),
  thumbnailUrl: z.string().nullish(),
  images: nullableArray(z.string()),
  facilities: nullableArray(z.string()),
  facilityItems: nullableArray(JinkoHotelFacilitySchema),
  policies: nullableArray(JinkoHotelPolicySchema),
  checkInTime: z.string().nullish(),
  checkOutTime: z.string().nullish(),
  coordinates: JinkoHotelCoordinatesSchema.nullish(),
  childAllowed: z.boolean().nullish(),
  petsAllowed: z.boolean().nullish()
})
export type HotelDetails = z.infer<typeof JinkoHotelDetailsSchema>

export const JinkoHotelReviewSchema = z.object({
  id: z.string(),
  headline: z.string().nullish(),
  score: z.number().nullish(),
  pros: z.string().nullish(),
  cons: z.string().nullish(),
  date: z.string().nullish(),
  language: z.string().nullish(),
  reviewerName: z.string().nullish()
})
export type HotelReview = z.infer<typeof JinkoHotelReviewSchema>

export const JinkoHotelReviewCategorySchema = z.object({
  name: z.string(),
  rating: z.number().nullish(),
  description: z.string().nullish()
})

export const JinkoHotelReviewsSummarySchema = z.object({
  pros: nullableArray(z.string()),
  cons: nullableArray(z.string()),
  categories: nullableArray(JinkoHotelReviewCategorySchema),
  updatedAt: z.string().nullish()
})

export const JinkoHotelReviewsSchema = z.object({
  summary: JinkoHotelReviewsSummarySchema.nullish(),
  reviews: nullableArray(JinkoHotelReviewSchema)
})
export type HotelReviews = z.infer<typeof JinkoHotelReviewsSchema>

export const JinkoHotelDetailsResponseSchema = z.object({
  hotel: JinkoHotelDetailsSchema,
  rooms: nullableArray(JinkoHotelDetailsRoomSchema)
})

export const HotelDetailsResponseSchema = JinkoHotelDetailsResponseSchema.extend({
  reviews: JinkoHotelReviewsSchema.nullish()
})
export type HotelDetailsResponse = z.infer<typeof HotelDetailsResponseSchema>

export const HotelDetailsRequestSchema = z.object({
  id: z.string().min(1)
})
