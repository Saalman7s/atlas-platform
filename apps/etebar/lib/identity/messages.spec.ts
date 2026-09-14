import { describe, expect, it } from 'vitest'
import { identityOutcomeMessage } from './messages'
import type { IdentityOutcome } from './decide'

const OUTCOMES: IdentityOutcome[] = [
  { code: 'VERIFIED' },
  { code: 'MOBILE_NOT_OWNED' },
  { code: 'IDENTITY_NOT_MATCHED' },
  { code: 'IDENTITY_DECEASED' },
  { code: 'NAME_MISMATCH', registryPerson: { nationalCode: '0010000018', firstName: 'ع', lastName: 'م', fatherName: null, isAlive: true } },
  { code: 'INVALID_INPUT', field: 'birthDate', message: 'تاریخ تولد جلالی نامعتبر است' },
  { code: 'RATE_LIMITED' },
  { code: 'SERVICE_UNAVAILABLE', kycErrorCode: 'TIMEOUT', message: 'timeout' },
]

describe('identityOutcomeMessage', () => {
  it.each(OUTCOMES)('پیام و httpStatus برای $code تعریف شده', (outcome) => {
    const result = identityOutcomeMessage(outcome)
    expect(typeof result.httpStatus).toBe('number')
    if (outcome.code !== 'VERIFIED') expect(result.message.length).toBeGreaterThan(0)
  })

  it('INVALID_INPUT پیام خودِ provider را برمی‌گرداند', () => {
    const result = identityOutcomeMessage({ code: 'INVALID_INPUT', field: 'mobile', message: 'پیام سفارشی' })
    expect(result.message).toBe('پیام سفارشی')
    expect(result.httpStatus).toBe(422)
  })

  it('NAME_MISMATCH → 409', () => {
    expect(identityOutcomeMessage({ code: 'NAME_MISMATCH', registryPerson: { nationalCode: '', firstName: '', lastName: '', fatherName: null, isAlive: true } }).httpStatus).toBe(409)
  })

  it('RATE_LIMITED → 429 و SERVICE_UNAVAILABLE → 503', () => {
    expect(identityOutcomeMessage({ code: 'RATE_LIMITED' }).httpStatus).toBe(429)
    expect(identityOutcomeMessage({ code: 'SERVICE_UNAVAILABLE', kycErrorCode: 'NETWORK', message: 'x' }).httpStatus).toBe(503)
  })
})
