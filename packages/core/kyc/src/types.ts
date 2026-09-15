export type KycProviderName = 'zohal' | 'mock'

export interface KycMeta {
  provider: KycProviderName
  requestId?: string
  httpStatus?: number
  durationMs: number
}

export type KycErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'INSUFFICIENT_CREDIT'
  | 'BAD_REQUEST'
  | 'SERVICE_NOT_FOUND'
  | 'SERVICE_UNAVAILABLE'
  | 'PROVIDER_INTERNAL'
  | 'TIMEOUT'
  | 'NETWORK'
  | 'BAD_RESPONSE'

export type KycFailure =
  | { outcome: 'INVALID_INPUT'; field: 'nationalCode' | 'mobile' | 'birthDate' | null; message: string; meta: KycMeta }
  | { outcome: 'PROVIDER_ERROR'; code: KycErrorCode; message: string; meta: KycMeta; raw?: unknown }

export type MobileOwnershipResult =
  | { outcome: 'MATCHED' | 'NOT_MATCHED'; meta: KycMeta }
  | KycFailure

/**
 * مقدارها **عیناً** همان‌اند که ثبت احوال برگرداند (مثلاً «سيدعباس» با «ي» عربی و بدون فاصله) —
 * مرجع حقوقی‌اند و پکیج نرمالشان نمی‌کند. مصرف‌کننده برای ذخیرهٔ قابل‌جست‌وجو `normalizePersianText`
 * (`@atlas/persian-text`) را روی آن‌ها صدا بزند و نسخهٔ خام را هم کنارش نگه دارد.
 */
export interface RegistryPerson {
  nationalCode: string
  firstName: string
  lastName: string
  fatherName: string | null
  isAlive: boolean | null
}

export type NationalIdentityResult =
  | { outcome: 'MATCHED'; person: RegistryPerson; meta: KycMeta }
  | { outcome: 'NOT_MATCHED'; meta: KycMeta }
  | KycFailure

export interface KycProvider {
  readonly name: KycProviderName
  checkMobileOwnership(input: { nationalCode: string; mobile: string }): Promise<MobileOwnershipResult>
  inquireNationalIdentity(input: { nationalCode: string; birthDate: string | Date }): Promise<NationalIdentityResult>
}

export type KycConfig =
  | { provider: 'zohal'; token: string; baseUrl?: string; timeoutMs?: number; fetch?: typeof fetch }
  | {
      provider: 'mock'
      resolvePerson?: (nationalCode: string) => Promise<Omit<RegistryPerson, 'isAlive'> | null>
      allowInProduction?: boolean
    }
