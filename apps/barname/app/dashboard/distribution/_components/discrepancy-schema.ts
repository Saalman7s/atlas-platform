// Same shape as `delivery-schema.ts` (zod object reused by the matching API route). `photoKeys`
// is multi-file — like `photo` on the delivery side, the files themselves travel as repeated
// `photos` entries in the same `FormData` and are validated in the route, not here.
import { z } from 'zod'

export const discrepancyFormSchema = z.object({
  waybillId: z.string().uuid('بارنامه نامعتبر است'),
  // کارت ۲۵: بازپخش بی‌تکرار صف آفلاین — کلید بی‌تکراری `Discrepancy.clientUuid` همین فیلد
  // را تصاحب می‌کند، همان الگوی `delivery-schema.ts`'s `clientUuid`.
  clientUuid: z.string().uuid('clientUuid نامعتبر است').optional(),
  kind: z.enum(['SHORTAGE', 'LOST']),
  count: z.coerce.number().int('تعداد باید عدد صحیح باشد').positive('تعداد باید مثبت باشد'),
  description: z.string().trim().max(1000, 'توضیح بیش از حد طولانی است').optional(),
})

// `count` uses `z.coerce.number()` so a `<input type="number">`'s string value is accepted —
// that makes this schema's *input* type (what `useForm` is typed with) differ from its *output*
// type (what `handleSubmit`'s callback receives), same reason as `waybill-schema.ts`.
export type DiscrepancyFormInput = z.input<typeof discrepancyFormSchema>
export type DiscrepancyFormValues = z.output<typeof discrepancyFormSchema>

/** `photos` (plural, repeated) deliberately omitted — it is a `File[]`, checked by the route. */
export const DISCREPANCY_ALLOWED_KEYS = new Set([
  'waybillId',
  'clientUuid',
  'kind',
  'count',
  'description',
  'photos',
])
