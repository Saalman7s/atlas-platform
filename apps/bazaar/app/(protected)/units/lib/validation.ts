// Source: apps/bazaar/app/(protected)/brands/lib/validation.ts (همان ساختار)
// Q23=الف · Q25=الف · Q26=الف · Q38=الف
import { z } from 'zod'

export const UNIT_DIMENSIONS = ['WEIGHT', 'VOLUME', 'COUNT', 'LENGTH'] as const
export type UnitDimension = (typeof UNIT_DIMENSIONS)[number]

export const DIMENSION_LABELS: Record<UnitDimension, string> = {
  WEIGHT: 'وزن',
  VOLUME: 'حجم',
  COUNT: 'تعداد',
  LENGTH: 'طول',
}

// ── فیلدهای مشترک (create و patch هر دو استفاده می‌کنند) ───────────────────

const nameField = z.string().trim().min(1, 'نام واحد الزامی است')
const codeField = z.string().trim().min(1, 'کد واحد الزامی است').max(20, 'کد نباید بیشتر از ۲۰ کاراکتر باشد')
const dimensionField = z.enum(UNIT_DIMENSIONS, { message: 'بُعد واحد نامعتبر است' })
const factorToBaseField = z
  .number({ message: 'ضریب باید عدد باشد' })
  .int('ضریب باید عدد صحیح باشد')
  .min(1, 'ضریب باید حداقل ۱ باشد')
const decimalsField = z
  .number({ message: 'رقم اعشار باید عدد باشد' })
  .int('رقم اعشار باید عدد صحیح باشد')
  .min(0, 'رقم اعشار نمی‌تواند منفی باشد')
  .max(3, 'رقم اعشار حداکثر ۳ است')
const noteField = z.string().trim().max(500, 'یادداشت نباید بیشتر از ۵۰۰ کاراکتر باشد').optional()
const isActiveField = z.boolean().optional()

// ── فرم UI (create) ──────────────────────────────────────────────────────────

export const unitFormSchema = z.object({
  name: nameField,
  code: codeField,
  dimension: dimensionField,
  factorToBase: factorToBaseField,
  decimals: decimalsField,
  note: noteField,
})

export type UnitFormValues = z.infer<typeof unitFormSchema>

export const defaultUnitFormValues: UnitFormValues = {
  name: '',
  code: '',
  dimension: 'COUNT',
  factorToBase: 1,
  decimals: 0,
  note: '',
}

export function toUnitCreatePayload(values: UnitFormValues) {
  return {
    name: values.name,
    code: values.code,
    dimension: values.dimension,
    factorToBase: values.factorToBase,
    decimals: values.decimals,
    note: values.note || undefined,
  }
}

// ── API schema POST — isSystem عمداً strip می‌شود تا هیچ‌کس نتواند سیستمی بسازد (Q38) ──

export const unitApiPostSchema = z.object({
  name: nameField,
  code: codeField,
  dimension: dimensionField,
  factorToBase: factorToBaseField,
  decimals: decimalsField,
  note: noteField,
  // isSystem intentionally absent — strip
})

export type UnitApiPostInput = z.infer<typeof unitApiPostSchema>

// ── API schema PATCH — همهٔ فیلدها اختیاری؛ isSystem همچنان غایب ────────────

export const unitApiPatchSchema = z.object({
  name: nameField.optional(),
  code: codeField.optional(),
  dimension: dimensionField.optional(),
  factorToBase: factorToBaseField.optional(),
  decimals: decimalsField.optional(),
  note: noteField,
  isActive: isActiveField,
})

export type UnitApiPatchInput = z.infer<typeof unitApiPatchSchema>
