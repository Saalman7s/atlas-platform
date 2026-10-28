import { z } from 'zod'
import type { KycErrorCode, KycFailure, KycMeta, MobileOwnershipResult, NationalIdentityResult } from '../../types'
import type { ZohalCallResult } from './client'

const zohalEnvelopeSchema = z.object({
  result: z.number(),
  response_body: z.object({
    data: z.unknown(),
    error_code: z.string().nullable(),
    message: z.string(),
  }),
})

const shahkarDataSchema = z.object({ matched: z.boolean() })

const identityDataSchema = z.object({
  matched: z.boolean(),
  first_name: z.string().nullable(),
  last_name: z.string().nullable(),
  father_name: z.string().nullable(),
  alive: z.boolean().nullable(),
})

function buildMeta(call: ZohalCallResult): KycMeta {
  if (call.kind === 'response') {
    return { provider: 'zohal', requestId: call.requestId, httpStatus: call.httpStatus, durationMs: call.durationMs }
  }
  return { provider: 'zohal', durationMs: call.durationMs }
}

function providerError(code: KycErrorCode, message: string, meta: KycMeta, raw?: unknown): KycFailure {
  return { outcome: 'PROVIDER_ERROR', code, message, meta, raw }
}

/** پیشوند `national_code:`/`birth_date:`/`mobile:` پیام خطای زحل → فیلد تایپ‌شدهٔ پکیج (بخش ۴.۴ سند). */
function fieldFromInvalidMessage(message: string): 'nationalCode' | 'mobile' | 'birthDate' | null {
  const prefix = message.split(':')[0]?.trim()
  if (prefix === 'national_code') return 'nationalCode'
  if (prefix === 'birth_date') return 'birthDate'
  if (prefix === 'mobile') return 'mobile'
  return null
}

/**
 * شارژ نبودن کیف‌پول زحل — مشکل عملیاتی/پیکربندی است، نه ورودی نامعتبر کاربر.
 * مثال پیام زنده: «کیف پول اعتبار کافی جهت انجام فرایند درخواست را ندارد لطفا حساب خود را شارژ کنید».
 * پیام‌های خطای ورودی‌نامعتبر واقعی با `national_code:` / `birth_date:` / `mobile:` شروع می‌شوند؛
 * هیچ‌کدام «کیف پول» ندارند، پس این چک امن است.
 */
function isInsufficientCreditMessage(message: string): boolean {
  return message.includes('کیف پول') || message.includes('اعتبار کافی')
}

function extractMessage(body: unknown, fallback: string): string {
  const parsed = zohalEnvelopeSchema.safeParse(body)
  return parsed.success ? parsed.data.response_body.message : fallback
}

type ParsedZohalResponse = { ok: true; data: unknown; meta: KycMeta } | { ok: false; failure: KycFailure }

/**
 * منطق مشترک شاهکار/ثبت احوال (بخش ۴.۴): وضعیت‌های ۴۰۱/۴۰۳/۴۰۴/۵۰۳ فقط از httpStatus
 * می‌آیند و ممکن است بدنهٔ استاندارد نداشته باشند (هنوز نمونهٔ واقعی‌شان در فاز ۰ ثبت نشده،
 * پس فقط از fallback فارسی استفاده می‌شود)؛ نتیجهٔ موفق/۴۰۰/۵۰۰ نیاز به envelope کامل دارد.
 */
function parseZohalResponse(call: ZohalCallResult): ParsedZohalResponse {
  const meta = buildMeta(call)

  if (call.kind === 'timeout') return { ok: false, failure: providerError('TIMEOUT', 'زمان پاسخ زحل به پایان رسید', meta) }
  if (call.kind === 'network') return { ok: false, failure: providerError('NETWORK', 'ارتباط با زحل برقرار نشد', meta) }
  if (!call.bodyIsJson) return { ok: false, failure: providerError('BAD_RESPONSE', 'پاسخ زحل JSON معتبر نبود', meta, call.rawText.slice(0, 2000)) }

  const { httpStatus, body } = call

  if (httpStatus === 401) return { ok: false, failure: providerError('UNAUTHORIZED', extractMessage(body, 'توکن زحل نامعتبر است'), meta) }
  if (httpStatus === 403) return { ok: false, failure: providerError('FORBIDDEN', extractMessage(body, 'IP سرور نزد زحل ثبت نشده است'), meta) }
  if (httpStatus === 404) return { ok: false, failure: providerError('SERVICE_NOT_FOUND', extractMessage(body, 'سرویس مورد نظر یافت نشد'), meta) }
  if (httpStatus === 503) return { ok: false, failure: providerError('SERVICE_UNAVAILABLE', extractMessage(body, 'سرویس مورد نظر در حال حاضر در دسترس نیست'), meta) }

  const parsed = zohalEnvelopeSchema.safeParse(body)
  if (!parsed.success) return { ok: false, failure: providerError('BAD_RESPONSE', 'ساختار پاسخ زحل شناخته‌شده نبود', meta, body) }

  const { result, response_body } = parsed.data

  if (result === 5 || httpStatus === 500) return { ok: false, failure: providerError('PROVIDER_INTERNAL', response_body.message, meta) }
  if (result === 6 && response_body.error_code === 'invalid' && isInsufficientCreditMessage(response_body.message)) {
    return { ok: false, failure: providerError('INSUFFICIENT_CREDIT', response_body.message, meta) }
  }
  if (result === 6 && response_body.error_code === 'invalid') {
    return { ok: false, failure: { outcome: 'INVALID_INPUT', field: fieldFromInvalidMessage(response_body.message), message: response_body.message, meta } }
  }
  if (result === 4) return { ok: false, failure: providerError('BAD_REQUEST', response_body.message, meta) }
  if (result !== 1) return { ok: false, failure: providerError('BAD_RESPONSE', response_body.message, meta, body) }

  return { ok: true, data: response_body.data, meta }
}

export function mapShahkarResponse(call: ZohalCallResult): MobileOwnershipResult {
  const parsed = parseZohalResponse(call)
  if (!parsed.ok) return parsed.failure

  const data = shahkarDataSchema.safeParse(parsed.data)
  if (!data.success) return providerError('BAD_RESPONSE', 'پاسخ موفق شاهکار فیلد matched نداشت', parsed.meta, parsed.data)

  return { outcome: data.data.matched ? 'MATCHED' : 'NOT_MATCHED', meta: parsed.meta }
}

/**
 * `nationalCode` از ورودی خودمان می‌آید، نه از پاسخ زحل — نمونهٔ OpenAPI نشان می‌دهد این
 * فیلد در پاسخ ماسک‌شده برمی‌گردد (`"002xxxxxxx"`)، پس اعتماد به آن یعنی کد ملی ناقص را در
 * `RegistryPerson` ذخیره کنیم.
 */
export function mapNationalIdentityResponse(call: ZohalCallResult, queriedNationalCode: string): NationalIdentityResult {
  const parsed = parseZohalResponse(call)
  if (!parsed.ok) return parsed.failure

  const data = identityDataSchema.safeParse(parsed.data)
  if (!data.success) return providerError('BAD_RESPONSE', 'پاسخ ثبت احوال ساختار مورد انتظار را نداشت', parsed.meta, parsed.data)

  if (!data.data.matched) return { outcome: 'NOT_MATCHED', meta: parsed.meta }
  if (!data.data.first_name || !data.data.last_name) {
    return providerError('BAD_RESPONSE', 'پاسخ matched ثبت احوال بدون نام بود', parsed.meta, parsed.data)
  }

  return {
    outcome: 'MATCHED',
    person: {
      nationalCode: queriedNationalCode,
      firstName: data.data.first_name,
      lastName: data.data.last_name,
      fatherName: data.data.father_name,
      isAlive: data.data.alive,
    },
    meta: parsed.meta,
  }
}
