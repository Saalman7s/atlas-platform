// فاز ۲۴ گام ۳ / کارت ۲۷ — پارس پارامتر گزارش، مشترک بین GET (query string) و POST (بدنه).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴-۱ · docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۳۴، ت۳۵، ت۴۰)
//
// این فایل تنها جایی است که «ورودی خام کاربر» را در برابر `ReportParameterSpec[]` یک
// تعریف zod می‌سازد — هم route.ts خودِ این پوشه و هم کارت ۲۹ (export) از همین
// `reportParamsFromSearchParams` می‌خوانند، دوباره نمی‌نویسند.
//
// 🔴 ت۴۰/رول ۷: این فایل هرگز organizationId/bookSetId را از ورودی نمی‌خواند و اسکیمای
// zod آن‌ها را در تعریف پارامتری نمی‌بیند — z.object پیش‌فرض هر کلید ناشناخته را کنار
// می‌گذارد (strip)، پس تزریق این دو فیلد در بدنه/query ساختاراً بی‌اثر است، نه با یک
// چک صریح که ممکن است یک روز جا بیفتد.
import { z } from 'zod'

import type { ReportParameterSpec, ReportDefinitionShape } from '@/lib/accounting/report/types'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** ت۳۷: پارامتر enum چندمقداری (مثل «statuses») وقتی شناخته می‌شود که پیش‌فرضش آرایه باشد —
 * هیچ نام گزارش/پارامتری این‌جا سخت‌کدنویسی نیست، دقیقاً به روح resolveActiveColumns در runner.ts. */
function isMultiValueEnum(spec: ReportParameterSpec): boolean {
  return spec.type === 'enum' && Array.isArray(spec.default)
}

function buildFieldSchema(spec: ReportParameterSpec): z.ZodTypeAny {
  let base: z.ZodTypeAny
  switch (spec.type) {
    case 'boolean':
      base = z.boolean({ message: `«${spec.label}» باید بولی باشد` })
      break
    case 'date':
      base = z.string().regex(DATE_RE, `«${spec.label}» باید به شکل YYYY-MM-DD باشد`)
      break
    case 'enum': {
      const values = (spec.options ?? []).map((option) => option.value)
      const oneOf = values.length > 0 ? (values as [string, ...string[]]) : (['—'] as [string])
      const enumSchema = z.enum(oneOf, { message: `مقدار پارامتر «${spec.label}» نامعتبر است` })
      base = isMultiValueEnum(spec) ? z.array(enumSchema) : enumSchema
      break
    }
    case 'string':
    default:
      base = z.string({ message: `«${spec.label}» باید رشته باشد` })
  }

  if (spec.default !== undefined) return base.optional().default(spec.default as never)
  return spec.required ? base : base.optional()
}

/** یک zod object از روی `parameters` تعریف می‌سازد — کلید ناشناخته (organizationId،
 * bookSetId، هر چیز دیگر) به‌طور پیش‌فرض حذف می‌شود، هرگز throw نمی‌کند. */
export function buildReportParamsSchema(definition: ReportDefinitionShape) {
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const spec of definition.parameters) {
    shape[spec.key] = buildFieldSchema(spec)
  }
  return z.object(shape)
}

export type ParseReportParamsResult =
  | { success: true; data: Record<string, unknown> }
  | { success: false; message: string }

/**
 * ورودی خام (بدنهٔ POST یا شیء ساخته‌شده از query string) را در برابر `parameters`
 * تعریف اعتبارسنجی می‌کند. پیام‌های فارسی، ۴۲۲ روی route (کارت ۱۵ الگو).
 */
export function parseReportParams(definition: ReportDefinitionShape, input: Record<string, unknown>): ParseReportParamsResult {
  for (const spec of definition.parameters) {
    const provided = input[spec.key]
    const missing = provided === undefined || provided === null
    if (missing && spec.default === undefined && spec.required) {
      return { success: false, message: `پارامتر «${spec.label}» الزامی است` }
    }
  }

  const schema = buildReportParamsSchema(definition)
  const result = schema.safeParse(input)
  if (!result.success) {
    return { success: false, message: result.error.issues[0]?.message ?? 'پارامترهای گزارش نامعتبرند' }
  }

  return { success: true, data: result.data as Record<string, unknown> }
}

/**
 * `URLSearchParams` را به شیء خام (هنوز اعتبارسنجی‌نشده) تبدیل می‌کند که بعد به
 * `parseReportParams` داده می‌شود. کارت ۲۹ (export) این را برای GET با query string
 * می‌خواند — هدف کل این فایل همین است، وگرنه کارت ۲۹ مجبور بود این تبدیل را دوباره
 * بنویسد.
 *
 * بولی: `'true'` رشته‌ای. enum چندمقداری: یا چند بار همان کلید در query (`?statuses=A&statuses=B`)
 * یا یک‌بار با کاما جدا (`?statuses=A,B`) — هر دو پذیرفته می‌شود.
 */
export function reportParamsFromSearchParams(
  definition: ReportDefinitionShape,
  searchParams: URLSearchParams,
): Record<string, unknown> {
  const raw: Record<string, unknown> = {}

  for (const spec of definition.parameters) {
    const values = searchParams.getAll(spec.key)
    if (values.length === 0) continue

    if (spec.type === 'boolean') {
      raw[spec.key] = values[0] === 'true'
      continue
    }

    if (isMultiValueEnum(spec)) {
      raw[spec.key] = values.length > 1 ? values : values[0].split(',').map((v) => v.trim()).filter(Boolean)
      continue
    }

    raw[spec.key] = values[0]
  }

  return raw
}
