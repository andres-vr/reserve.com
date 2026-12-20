import { z } from 'zod'
import { JinkoFlightMoneySchema, JinkoFlightOfferSchema } from './flights.types'

export const BookingTravelerSchema = z.object({
  travelerType: z.enum(['adult', 'child', 'infant']),
  firstName: z.string(),
  lastName: z.string(),
  dateOfBirth: z.iso.date()
})

export const BookingContactSchema = z.object({
  email: z.email(),
  phone: z.string()
})

export const FlightBookingPickSchema = z.object({
  token: z.string(),
  label: z.string(),
  price: z.string().nullable(),
  priceMoney: JinkoFlightMoneySchema.nullable(),
  brand: z.string().nullable()
})

export const CheckoutStateSchema = z.object({
  offer: JinkoFlightOfferSchema.nullable(),
  picks: z.array(FlightBookingPickSchema),
  travelers: z.array(BookingTravelerSchema),
  contact: BookingContactSchema,
  requestsText: z.string()
})
export type CheckoutState = z.infer<typeof CheckoutStateSchema>
