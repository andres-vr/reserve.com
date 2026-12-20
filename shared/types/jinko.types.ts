import { z } from 'zod'

export const JinkoErrorSchema = z.object({
  error: z.union([z.string().min(1), z.object({ message: z.string().min(1) })]).optional(),
  message: z.string().min(1).optional(),
  detail: z.string().min(1).optional()
})
export type JinkoError = z.infer<typeof JinkoErrorSchema>
