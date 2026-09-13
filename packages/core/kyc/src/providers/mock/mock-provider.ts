import type { KycFailure, KycMeta, KycProvider, RegistryPerson } from '../../types'
import { isValidIranMobile } from '../../utils/mobile'
import { isValidNationalCode, normalizeNationalCode } from '../../utils/national-code'
import { isValidJalaliDate, toJalaliBirthDate } from '../../utils/birth-date'
import { MOCK_SCENARIOS } from './scenarios'

export type MockProviderConfig = {
  resolvePerson?: (nationalCode: string) => Promise<Omit<RegistryPerson, 'isAlive'> | null>
  allowInProduction?: boolean
}

const MOCK_DELAY_MS = 300

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function invalidInput(field: 'nationalCode' | 'mobile' | 'birthDate', message: string, meta: KycMeta): KycFailure {
  return { outcome: 'INVALID_INPUT', field, message, meta }
}

function providerError(code: 'SERVICE_UNAVAILABLE' | 'TIMEOUT', meta: KycMeta): KycFailure {
  const message = code === 'SERVICE_UNAVAILABLE' ? 'سرویس آزمایشی زحل موقتاً در دسترس نیست' : 'سرویس آزمایشی زحل با تأخیر پاسخ نداد'
  return { outcome: 'PROVIDER_ERROR', code, message, meta }
}

export function createMockProvider(config: MockProviderConfig = {}): KycProvider {
  if (process.env.NODE_ENV === 'production' && !config.allowInProduction) {
    throw new Error('provider mock نباید در production استفاده شود؛ برای اجازهٔ عمدی allowInProduction: true بدهید')
  }

  return {
    name: 'mock',

    async checkMobileOwnership({ nationalCode, mobile }) {
      const localMeta: KycMeta = { provider: 'mock', durationMs: 0 }
      if (!isValidNationalCode(nationalCode)) return invalidInput('nationalCode', 'کد ملی نامعتبر است', localMeta)
      if (!isValidIranMobile(mobile)) return invalidInput('mobile', 'شماره موبایل نامعتبر است', localMeta)

      await delay(MOCK_DELAY_MS)
      const meta: KycMeta = { provider: 'mock', durationMs: MOCK_DELAY_MS }
      const scenario = MOCK_SCENARIOS[normalizeNationalCode(nationalCode)]

      if (!scenario || scenario.shahkar === 'MATCHED') return { outcome: 'MATCHED', meta }
      if (scenario.shahkar === 'NOT_MATCHED') return { outcome: 'NOT_MATCHED', meta }
      return providerError(scenario.shahkar, meta)
    },

    async inquireNationalIdentity({ nationalCode, birthDate }) {
      const localMeta: KycMeta = { provider: 'mock', durationMs: 0 }
      if (!isValidNationalCode(nationalCode)) return invalidInput('nationalCode', 'کد ملی نامعتبر است', localMeta)

      const jalaliBirthDate = toJalaliBirthDate(birthDate)
      if (!isValidJalaliDate(jalaliBirthDate)) return invalidInput('birthDate', 'تاریخ تولد جلالی نامعتبر است', localMeta)

      await delay(MOCK_DELAY_MS)
      const meta: KycMeta = { provider: 'mock', durationMs: MOCK_DELAY_MS }
      const normalizedNationalCode = normalizeNationalCode(nationalCode)
      const scenario = MOCK_SCENARIOS[normalizedNationalCode]

      if (scenario && scenario.identity.kind !== 'NONE') {
        switch (scenario.identity.kind) {
          case 'NOT_MATCHED':
            return { outcome: 'NOT_MATCHED', meta }
          case 'SERVICE_UNAVAILABLE':
            return providerError('SERVICE_UNAVAILABLE', meta)
          case 'TIMEOUT':
            return providerError('TIMEOUT', meta)
          case 'INVALID_INPUT':
            return invalidInput('birthDate', 'تاریخ تولد با ثبت احوال آزمایشی مطابقت ندارد', meta)
          case 'MATCHED':
            return { outcome: 'MATCHED', person: { nationalCode: normalizedNationalCode, ...scenario.identity.person }, meta }
        }
      }

      const resolved = await config.resolvePerson?.(normalizedNationalCode)
      const person: RegistryPerson = resolved
        ? { ...resolved, isAlive: true }
        : { nationalCode: normalizedNationalCode, firstName: 'کاربر', lastName: 'آزمایشی', fatherName: null, isAlive: true }
      return { outcome: 'MATCHED', person, meta }
    },
  }
}
