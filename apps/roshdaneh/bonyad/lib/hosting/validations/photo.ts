import { z } from 'zod'

export const uploadPhotoSchema = z.object({
  dataUrl: z.string().regex(/^data:image\/jpe?g;base64,/, 'فرمت تصویر نامعتبر است'),
})

export type UploadPhotoValues = z.infer<typeof uploadPhotoSchema>
