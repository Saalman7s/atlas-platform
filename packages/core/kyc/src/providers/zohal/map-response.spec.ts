import { describe, expect, it } from 'vitest'
import type { ZohalCallResult } from './client'
import { mapNationalIdentityResponse, mapShahkarResponse } from './map-response'

import shahkarMatched from './__fixtures__/shahkar-matched.json'
import shahkarNotMatched from './__fixtures__/shahkar-not-matched.json'
import shahkarInvalidNationalCode from './__fixtures__/shahkar-invalid-national-code.json'
import identityMatched from './__fixtures__/identity-matched.json'
import identityNotMatched from './__fixtures__/identity-not-matched.json'
import identityInvalidBirthDate from './__fixtures__/identity-invalid-birth-date.json'
import identityInvalidNationalCode from './__fixtures__/identity-invalid-national-code.json'
import genericError404 from './__fixtures__/generic-error-404.json'
import genericError500 from './__fixtures__/generic-error-500.json'
import genericError503 from './__fixtures__/generic-error-503.json'
import realUnauthorized401 from './__fixtures__/real-unauthorized-401.json'
import realIdentityNotMatched from './__fixtures__/real-identity-not-matched.json'
import realIdentityMatchedArabic from './__fixtures__/real-identity-matched-arabic-letters.json'
import zohalInsufficientCredit from './__fixtures__/zohal-insufficient-credit.json'

type Fixture = { httpStatus: number; body: unknown; requestId?: string }

function callFromFixture(fixture: Fixture): ZohalCallResult {
  return {
    kind: 'response',
    httpStatus: fixture.httpStatus,
    body: fixture.body,
    bodyIsJson: true,
    rawText: JSON.stringify(fixture.body),
    requestId: fixture.requestId,
    durationMs: 42,
  }
}

describe('mapShahkarResponse', () => {
  it('200 matched → MATCHED', () => {
    const result = mapShahkarResponse(callFromFixture(shahkarMatched))
    expect(result).toEqual({ outcome: 'MATCHED', meta: { provider: 'zohal', requestId: shahkarMatched.requestId, httpStatus: 200, durationMs: 42 } })
  })

  it('200 not matched → NOT_MATCHED', () => {
    const result = mapShahkarResponse(callFromFixture(shahkarNotMatched))
    expect(result).toEqual({ outcome: 'NOT_MATCHED', meta: expect.objectContaining({ httpStatus: 200 }) })
  })

  it('400 result=6 invalid با پیشوند national_code → INVALID_INPUT فیلد nationalCode', () => {
    const result = mapShahkarResponse(callFromFixture(shahkarInvalidNationalCode))
    expect(result).toMatchObject({ outcome: 'INVALID_INPUT', field: 'nationalCode' })
  })

  it('result=6/invalid با پیام کیف‌پول → INSUFFICIENT_CREDIT (نه INVALID_INPUT)', () => {
    const result = mapShahkarResponse(callFromFixture(zohalInsufficientCredit))
    expect(result).toMatchObject({
      outcome: 'PROVIDER_ERROR',
      code: 'INSUFFICIENT_CREDIT',
      message: 'کیف پول اعتبار کافی جهت انجام فرایند درخواست را ندارد لطفا حساب خود را شارژ کنید',
    })
  })

  it('404 → SERVICE_NOT_FOUND', () => {
    const result = mapShahkarResponse(callFromFixture(genericError404))
    expect(result).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'SERVICE_NOT_FOUND' })
  })

  it('500 → PROVIDER_INTERNAL', () => {
    const result = mapShahkarResponse(callFromFixture(genericError500))
    expect(result).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'PROVIDER_INTERNAL' })
  })

  it('503 → SERVICE_UNAVAILABLE', () => {
    const result = mapShahkarResponse(callFromFixture(genericError503))
    expect(result).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'SERVICE_UNAVAILABLE' })
  })

  it('پاسخ واقعی ۴۰۱ (result=6، error_code=not_authenticated) → UNAUTHORIZED با پیام خود زحل', () => {
    const result = mapShahkarResponse(callFromFixture(realUnauthorized401))
    expect(result).toMatchObject({
      outcome: 'PROVIDER_ERROR',
      code: 'UNAUTHORIZED',
      message: 'اطلاعات برای اعتبارسنجی ارسال نشده است.',
      meta: { httpStatus: 401, requestId: '995773bc377cb527c9ee324d784ec522' },
    })
  })

  it('401/403 فقط از httpStatus می‌آیند، حتی با بدنهٔ ناشناخته', () => {
    const unauthorized = mapShahkarResponse({ kind: 'response', httpStatus: 401, body: { message: 'Unauthorized' }, bodyIsJson: true, rawText: '', durationMs: 5 })
    expect(unauthorized).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'UNAUTHORIZED' })

    const forbidden = mapShahkarResponse({ kind: 'response', httpStatus: 403, body: { message: 'Forbidden' }, bodyIsJson: true, rawText: '', durationMs: 5 })
    expect(forbidden).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'FORBIDDEN' })
  })

  it('بدنهٔ غیر JSON → BAD_RESPONSE با raw محدود به ۲KB', () => {
    const longBody = 'x'.repeat(3000)
    const result = mapShahkarResponse({ kind: 'response', httpStatus: 200, body: undefined, bodyIsJson: false, rawText: longBody, durationMs: 5 })
    expect(result).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'BAD_RESPONSE' })
    expect((result as { raw?: string }).raw).toHaveLength(2000)
  })

  it('خطای شبکه → NETWORK و timeout → TIMEOUT', () => {
    expect(mapShahkarResponse({ kind: 'network', durationMs: 1 })).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'NETWORK' })
    expect(mapShahkarResponse({ kind: 'timeout', durationMs: 1 })).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'TIMEOUT' })
  })
})

describe('mapNationalIdentityResponse', () => {
  it('200 matched → MATCHED با nationalCode ورودی (نه مقدار ماسک‌شدهٔ پاسخ)', () => {
    const result = mapNationalIdentityResponse(callFromFixture(identityMatched), '0499370899')
    expect(result).toEqual({
      outcome: 'MATCHED',
      person: { nationalCode: '0499370899', firstName: 'نام', lastName: 'نام خانوادگی', fatherName: 'نام پدر', isAlive: true },
      meta: { provider: 'zohal', requestId: identityMatched.requestId, httpStatus: 200, durationMs: 42 },
    })
  })

  it('نام ثبت احوال با «ي»/«ك» عربی دست‌نخورده برمی‌گردد (مرجع؛ نرمال‌سازی کار مصرف‌کننده)', () => {
    const result = mapNationalIdentityResponse(callFromFixture(realIdentityMatchedArabic), '0010000011')
    expect(result).toMatchObject({
      outcome: 'MATCHED',
      person: { firstName: 'سيدعلي', lastName: 'كريمي نژاد', fatherName: 'سيدحسن', isAlive: true },
    })
  })

  it('پاسخ واقعی not matched (national_code و is_dead هم null) → NOT_MATCHED', () => {
    expect(mapNationalIdentityResponse(callFromFixture(realIdentityNotMatched), '0010000011')).toMatchObject({ outcome: 'NOT_MATCHED' })
  })

  it('200 not matched → NOT_MATCHED', () => {
    const result = mapNationalIdentityResponse(callFromFixture(identityNotMatched), '0499370899')
    expect(result).toMatchObject({ outcome: 'NOT_MATCHED' })
  })

  it('matched با نام خالی → BAD_RESPONSE (نه MATCHED نصفه)', () => {
    const bodyWithoutName = {
      response_body: { data: { matched: true, first_name: null, last_name: null, father_name: null, alive: true }, error_code: null, message: 'موفق' },
      result: 1,
    }
    const result = mapNationalIdentityResponse(callFromFixture({ httpStatus: 200, body: bodyWithoutName }), '0499370899')
    expect(result).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'BAD_RESPONSE' })
  })

  it('400 result=6 invalid با پیشوند birth_date → INVALID_INPUT فیلد birthDate', () => {
    const result = mapNationalIdentityResponse(callFromFixture(identityInvalidBirthDate), '0499370899')
    expect(result).toMatchObject({ outcome: 'INVALID_INPUT', field: 'birthDate' })
  })

  it('400 result=6 invalid با پیشوند national_code → INVALID_INPUT فیلد nationalCode', () => {
    const result = mapNationalIdentityResponse(callFromFixture(identityInvalidNationalCode), '0499370899')
    expect(result).toMatchObject({ outcome: 'INVALID_INPUT', field: 'nationalCode' })
  })

  it('result=6/invalid با پیام کیف‌پول → INSUFFICIENT_CREDIT (ثبت احوال هم)', () => {
    const result = mapNationalIdentityResponse(callFromFixture(zohalInsufficientCredit), '0499370899')
    expect(result).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'INSUFFICIENT_CREDIT' })
  })

  it('404/500/503 مثل شاهکار نگاشت می‌شوند', () => {
    expect(mapNationalIdentityResponse(callFromFixture(genericError404), 'x')).toMatchObject({ code: 'SERVICE_NOT_FOUND' })
    expect(mapNationalIdentityResponse(callFromFixture(genericError500), 'x')).toMatchObject({ code: 'PROVIDER_INTERNAL' })
    expect(mapNationalIdentityResponse(callFromFixture(genericError503), 'x')).toMatchObject({ code: 'SERVICE_UNAVAILABLE' })
  })
})
