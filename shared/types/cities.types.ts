import { z } from 'zod'

export const AirportSchema = z.object({
  name: z.string(),
  code: z.string(),
  lat: z.number(),
  lng: z.number(),
  members: z.number()
})

export const CitySchema = z.object({
  name: z.string(),
  countryCode: z.string(),
  lat: z.number(),
  lng: z.number(),
  population: z.number(),
  airports: z.array(AirportSchema)
})
export type City = z.infer<typeof CitySchema>
