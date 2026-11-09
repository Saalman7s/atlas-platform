// Source: apps/etebar/lib/validations/supplier.ts (`supplierFormSchema` shape — zod object +
// `toLatinDigits` preprocess on phone fields), adapted to `Waybill` (card 7). Colocated with the
// form per AGENT_TEMPLATE rule 3 — this app owns no `apps/barname/lib/validations/**` (card 6
// already split `lib/**` by filename and this path is not one of its files).
//
// This schema is also the base for the API's request-body validation
// (`app/api/waybills/route.ts`), extended there with `clientUuid` and made `.strict()` so an
// unexpected key (e.g. a client trying to pass `originBranchId`) is a 400, never a silent ignore
// (DECISIONS.md §ت۹ — "متصدی فقط شهر خودش", enforced server-side only).
import { z } from 'zod'
import { toLatinDigits } from '@atlas/persian-text'

// `.transform()`, not `.preprocess()` — `preprocess` widens this field's *input* type to
// `unknown` in the inferred schema type, which breaks `zodResolver`'s `Resolver<Input, ...,
// Output>` match against `useForm<WaybillFormValues>` (both sides must agree, since
// `WaybillFormValues` here is the schema's output type). `transform` keeps input `string`.
const phone = z
  .string()
  .min(10, 'شماره تلفن نامعتبر است')
  .max(15, 'شماره تلفن نامعتبر است')
  .transform((val) => toLatinDigits(val))

export const waybillFormSchema = z.object({
  destBranchId: z.string().uuid('شعبه‌ی مقصد را انتخاب کنید'),
  senderName: z.string().min(2, 'نام فرستنده حداقل ۲ کاراکتر'),
  senderPhone: phone,
  receiverName: z.string().min(2, 'نام گیرنده حداقل ۲ کاراکتر'),
  receiverPhone: phone,
  cargoDescription: z.string().min(2, 'شرح بار الزامی است'),
  // Money is always `Int` rials (DECISIONS.md §ت۸) — never a float, so pieces/amount are coerced
  // then asserted integer rather than left as `z.number()` (which would silently accept `12.5`).
  pieces: z.coerce.number().int('تعداد باید عدد صحیح باشد').positive('تعداد باید مثبت باشد'),
  amount: z.coerce.number().int('مبلغ باید ریال صحیح باشد').positive('مبلغ باید مثبت باشد'),
  freightMode: z.enum(['PREPAID', 'COLLECT']),
})

// `pieces`/`amount` use `z.coerce.number()` so a `<input type="number">`'s string value is
// accepted — that makes this schema's *input* type (`z.input`, what `useForm` is typed with)
// differ from its *output* type (`z.output`/`z.infer`, what `handleSubmit`'s callback receives
// after `zodResolver` runs): `useForm<WaybillFormInput, unknown, WaybillFormValues>` keeps both
// sides honest instead of forcing one mismatched type on both (TS2322/TS2345 otherwise).
export type WaybillFormInput = z.input<typeof waybillFormSchema>
export type WaybillFormValues = z.output<typeof waybillFormSchema>
