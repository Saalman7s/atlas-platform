import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMockProvider } from './mock-provider'

const VALID_NATIONAL_CODE = '0499370899'
const VALID_MOBILE = '09121234567'
const VALID_BIRTH_DATE = '1370/01/01'

describe('createMockProvider — production guard', () => {
  const originalEnv = process.env.NODE_ENV

  afterEach(() => {
    process.env.NODE_ENV = originalEnv
  })

  it('در production بدون allowInProduction، throw می‌کند', () => {
    process.env.NODE_ENV = 'production'
    expect(() => createMockProvider()).toThrow()
  })

  it('در production با allowInProduction:true، throw نمی‌کند', () => {
    process.env.NODE_ENV = 'production'
    expect(() => createMockProvider({ allowInProduction: true })).not.toThrow()
  })
})

describe('createMockProvider — اعتبارسنجی محلی', () => {
  it('کد ملی نامعتبر → INVALID_INPUT بدون تأخیر مصنوعی', async () => {
    const provider = createMockProvider()
    const result = await provider.checkMobileOwnership({ nationalCode: '123', mobile: VALID_MOBILE })
    expect(result).toMatchObject({ outcome: 'INVALID_INPUT', field: 'nationalCode' })
  })

  it('تاریخ تولد نامعتبر → INVALID_INPUT', async () => {
    const provider = createMockProvider()
    const result = await provider.inquireNationalIdentity({ nationalCode: VALID_NATIONAL_CODE, birthDate: '1404/12/30' })
    expect(result).toMatchObject({ outcome: 'INVALID_INPUT', field: 'birthDate' })
  })
})

describe('createMockProvider — سناریوهای جدول ۴.۶', () => {
  it('0010000011: شاهکار NOT_MATCHED', async () => {
    const provider = createMockProvider()
    const result = await provider.checkMobileOwnership({ nationalCode: '0010000011', mobile: VALID_MOBILE })
    expect(result).toEqual({ outcome: 'NOT_MATCHED', meta: { provider: 'mock', durationMs: 300 } })
  })

  it('0010000021: شاهکار MATCHED، ثبت احوال NOT_MATCHED', async () => {
    const provider = createMockProvider()
    expect(await provider.checkMobileOwnership({ nationalCode: '0010000021', mobile: VALID_MOBILE })).toMatchObject({ outcome: 'MATCHED' })
    expect(await provider.inquireNationalIdentity({ nationalCode: '0010000021', birthDate: VALID_BIRTH_DATE })).toMatchObject({ outcome: 'NOT_MATCHED' })
  })

  it('0010000038: ثبت احوال MATCHED با isAlive:false', async () => {
    const provider = createMockProvider()
    const result = await provider.inquireNationalIdentity({ nationalCode: '0010000038', birthDate: VALID_BIRTH_DATE })
    expect(result).toMatchObject({ outcome: 'MATCHED', person: { isAlive: false } })
  })

  it('0010000046: ثبت احوال MATCHED با نام «آزمون آزمایشی‌زاده»', async () => {
    const provider = createMockProvider()
    const result = await provider.inquireNationalIdentity({ nationalCode: '0010000046', birthDate: VALID_BIRTH_DATE })
    expect(result).toMatchObject({ outcome: 'MATCHED', person: { firstName: 'آزمون', lastName: 'آزمایشی‌زاده' } })
  })

  it('0010000054: شاهکار و ثبت احوال هر دو SERVICE_UNAVAILABLE', async () => {
    const provider = createMockProvider()
    expect(await provider.checkMobileOwnership({ nationalCode: '0010000054', mobile: VALID_MOBILE })).toMatchObject({ code: 'SERVICE_UNAVAILABLE' })
    expect(await provider.inquireNationalIdentity({ nationalCode: '0010000054', birthDate: VALID_BIRTH_DATE })).toMatchObject({ code: 'SERVICE_UNAVAILABLE' })
  })

  it('0010000062: شاهکار و ثبت احوال هر دو TIMEOUT', async () => {
    const provider = createMockProvider()
    expect(await provider.checkMobileOwnership({ nationalCode: '0010000062', mobile: VALID_MOBILE })).toMatchObject({ code: 'TIMEOUT' })
    expect(await provider.inquireNationalIdentity({ nationalCode: '0010000062', birthDate: VALID_BIRTH_DATE })).toMatchObject({ code: 'TIMEOUT' })
  })

  it('0010000070: شاهکار MATCHED، ثبت احوال INVALID_INPUT روی birthDate', async () => {
    const provider = createMockProvider()
    expect(await provider.checkMobileOwnership({ nationalCode: '0010000070', mobile: VALID_MOBILE })).toMatchObject({ outcome: 'MATCHED' })
    expect(await provider.inquireNationalIdentity({ nationalCode: '0010000070', birthDate: VALID_BIRTH_DATE })).toMatchObject({ outcome: 'INVALID_INPUT', field: 'birthDate' })
  })
})

describe('createMockProvider — پیش‌فرض', () => {
  it('کد ملی معتبر خارج از جدول → شاهکار MATCHED (بدون توجه به موبایل)', async () => {
    const provider = createMockProvider()
    const result = await provider.checkMobileOwnership({ nationalCode: VALID_NATIONAL_CODE, mobile: '09000000000' })
    expect(result).toMatchObject({ outcome: 'MATCHED' })
  })

  it('resolvePerson نام رکورد dev را برمی‌گرداند', async () => {
    const resolvePerson = vi.fn().mockResolvedValue({ nationalCode: VALID_NATIONAL_CODE, firstName: 'سعید', lastName: 'رضایی', fatherName: 'علی' })
    const provider = createMockProvider({ resolvePerson })
    const result = await provider.inquireNationalIdentity({ nationalCode: VALID_NATIONAL_CODE, birthDate: VALID_BIRTH_DATE })
    expect(result).toMatchObject({ outcome: 'MATCHED', person: { firstName: 'سعید', lastName: 'رضایی', isAlive: true } })
    expect(resolvePerson).toHaveBeenCalledWith(VALID_NATIONAL_CODE)
  })

  it('resolvePerson نبود یا null → نام آزمایشی جایگزین', async () => {
    const provider = createMockProvider()
    const result = await provider.inquireNationalIdentity({ nationalCode: VALID_NATIONAL_CODE, birthDate: VALID_BIRTH_DATE })
    expect(result).toMatchObject({ outcome: 'MATCHED', person: { firstName: 'کاربر', lastName: 'آزمایشی' } })
  })
})
