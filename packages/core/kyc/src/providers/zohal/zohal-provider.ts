import type { KycFailure, KycMeta, KycProvider } from '../../types'
import { isValidIranMobile, normalizeIranMobile } from '../../utils/mobile'
import { isValidNationalCode, normalizeNationalCode } from '../../utils/national-code'
import { isValidJalaliDate, toJalaliBirthDate } from '../../utils/birth-date'
import { callZohal } from './client'
import { mapNationalIdentityResponse, mapShahkarResponse } from './map-response'

export type ZohalProviderConfig = {
  token: string
  baseUrl?: string
  timeoutMs?: number
  fetch?: typeof fetch
}

const DEFAULT_BASE_URL = 'https://service.zohal.io/api/v0'
const DEFAULT_TIMEOUT_MS = 20000

function localMeta(): KycMeta {
  return { provider: 'zohal', durationMs: 0 }
}

function invalidInput(field: 'nationalCode' | 'mobile' | 'birthDate', message: string): KycFailure {
  return { outcome: 'INVALID_INPUT', field, message, meta: localMeta() }
}

export function createZohalProvider(config: ZohalProviderConfig): KycProvider {
  if (!config.token) throw new Error('توکن زحل الزامی است (KycConfig.token خالی است)')

  const clientConfig = {
    token: config.token,
    baseUrl: config.baseUrl ?? DEFAULT_BASE_URL,
    timeoutMs: config.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    fetch: config.fetch,
  }

  return {
    name: 'zohal',

    async checkMobileOwnership({ nationalCode, mobile }) {
      if (!isValidNationalCode(nationalCode)) return invalidInput('nationalCode', 'کد ملی نامعتبر است')
      if (!isValidIranMobile(mobile)) return invalidInput('mobile', 'شماره موبایل نامعتبر است')

      const call = await callZohal(clientConfig, '/services/inquiry/shahkar', {
        national_code: normalizeNationalCode(nationalCode),
        mobile: normalizeIranMobile(mobile),
      })
      return mapShahkarResponse(call)
    },

    async inquireNationalIdentity({ nationalCode, birthDate }) {
      if (!isValidNationalCode(nationalCode)) return invalidInput('nationalCode', 'کد ملی نامعتبر است')

      const jalaliBirthDate = toJalaliBirthDate(birthDate)
      if (!isValidJalaliDate(jalaliBirthDate)) return invalidInput('birthDate', 'تاریخ تولد جلالی نامعتبر است')

      const normalizedNationalCode = normalizeNationalCode(nationalCode)
      const call = await callZohal(clientConfig, '/services/inquiry/national_identity_inquiry', {
        national_code: normalizedNationalCode,
        birth_date: jalaliBirthDate,
      })
      return mapNationalIdentityResponse(call, normalizedNationalCode)
    },
  }
}
