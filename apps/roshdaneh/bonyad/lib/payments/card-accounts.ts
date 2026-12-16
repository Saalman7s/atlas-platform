import { z } from 'zod'

const persianDigits = /[۰-۹]/g
const arabicDigits = /[٠-٩]/g
const toLatin = (value: string) => value
  .replace(persianDigits, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
  .replace(arabicDigits, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))

/** Normalize a 16-digit Iranian bank card number. */
export function normalizeCardNumber(value: string): string {
  return toLatin(value).replace(/[\s\-.]/g, '')
}

/** Normalize an Iranian Sheba (IR + 24 digits). Empty input becomes null. */
export function normalizeIban(value: string | null | undefined): string | null {
  if (value == null) return null
  const raw = toLatin(value).replace(/[\s\-.]/g, '').toUpperCase()
  if (!raw) return null
  const iban = raw.startsWith('IR') ? raw : `IR${raw}`
  return /^IR\d{24}$/.test(iban) ? iban : ''
}

export function formatCardNumber(value: string): string {
  return value.replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function formatIban(value: string): string {
  return value.replace(/(IR\d{2})(\d{4})?(\d{4})?(\d{4})?(\d{4})?(\d{4})?(\d{2})?/, (_, ...groups) =>
    groups.filter(Boolean).join(' '))
}

const optionalText = (max: number) => z.string().trim().max(max).optional().transform((value) => value || null)

const fields = {
  cardNumber: z.string().transform(normalizeCardNumber).refine((value) => /^\d{16}$/.test(value), 'شمارهٔ کارت باید ۱۶ رقم باشد.'),
  holderName: z.string().trim().min(2, 'نام صاحب حساب را وارد کنید.').max(100, 'نام صاحب حساب طولانی است.'),
  bankName: optionalText(60),
  iban: z.string().optional().transform((value) => normalizeIban(value)).refine((value) => value !== '', 'شمارهٔ شبا باید با IR و ۲۴ رقم باشد.'),
  label: optionalText(60),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(-1000).max(1000),
}

export const cardAccountCreateSchema = z.object({
  ...fields,
  isActive: fields.isActive.default(true),
  sortOrder: fields.sortOrder.default(0),
})
export const cardAccountUpdateSchema = z.object(fields).partial()
export type CardAccountInput = z.infer<typeof cardAccountCreateSchema>
