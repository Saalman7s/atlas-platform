// Source: apps/barname/app/dashboard/issue/_components/waybill-schema.ts (zod object + `.transform`
// phone normalisation — kept as `.transform`, not `.preprocess`, for the same `zodResolver`
// input/output-type reason documented there). Colocated with the sheet per `AGENT_TEMPLATE.md`
// rule 3, and reused by `api/deliveries/route.ts` the same way `waybill-schema.ts` is reused by
// `api/waybills/route.ts`.
//
// 🔴 This object *is* the request-body whitelist (DECISIONS.md §ت۹ — "نماینده مبلغ را ویرایش
// نمی‌کند"): `collectedAmount` has no field here, full stop — it is computed server-side from the
// waybill's own `amount`/`freightMode`, never taken off the wire. `photo` is deliberately absent
// from this shape: it travels as a `File` in the same `FormData`, validated separately in the
// route (a `File` has no meaningful zod primitive), and the route's own key allow-list is what
// actually enforces "no key outside the whitelist" for both parts of the body together.
import { z } from 'zod'
import { toLatinDigits } from '@atlas/persian-text'

const phone = z
  .string()
  .min(10, 'شماره تلفن نامعتبر است')
  .max(15, 'شماره تلفن نامعتبر است')
  .transform((val) => toLatinDigits(val))

// Card 22, bug 3: `.optional()` only covers the key being absent — when the sheet submits an
// empty string (receiver didn't have/give a national code, a real tablet scenario per
// DECISIONS.md §ت۹), `toLatinDigits('')` is still `''`, and `/^\d{10}$/.test('')` is `false`, so
// every delivery with no national code failed validation. `''` is now an explicit pass, same as
// `undefined` already was via `.optional()` below.
const nationalCode = z
  .string()
  .transform((val) => toLatinDigits(val))
  .refine((val) => val === '' || /^\d{10}$/.test(val), 'کد ملی باید ۱۰ رقم باشد')

export const deliveryFormSchema = z.object({
  waybillId: z.string().uuid('بارنامه نامعتبر است'),
  // آماده برای صف آفلاین کارت ۱۶ — هیچ ستونی از `Delivery` روی آن سوار نیست، و کلید
  // بی‌تکراری همین کارت `Delivery.waybillId @unique` است، نه این فیلد.
  clientUuid: z.string().uuid('clientUuid نامعتبر است').optional(),
  receiverName: z.string().min(2, 'نام گیرنده حداقل ۲ کاراکتر'),
  receiverNationalCode: nationalCode.optional(),
  receiverPhone: phone,
  signatureDataUrl: z.string().startsWith('data:image/', 'امضا نامعتبر است').optional(),
  deliveredAt: z.string().optional(),
})

export type DeliveryFormValues = z.infer<typeof deliveryFormSchema>

/** Every key this route (and this form) is allowed to see on the wire, `photo` included — the
 * route checks incoming `FormData` keys against this set *before* anything is parsed. */
export const DELIVERY_ALLOWED_KEYS = new Set([
  'waybillId',
  'clientUuid',
  'receiverName',
  'receiverNationalCode',
  'receiverPhone',
  'signatureDataUrl',
  'photo',
  'deliveredAt',
])
