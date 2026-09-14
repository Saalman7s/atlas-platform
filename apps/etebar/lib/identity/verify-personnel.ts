/**
 * Orchestrator احراز هویت (سند IDENTITY_VERIFICATION.md §۷.۲): rate limit → «قبلاً تأیید شده؟»
 * → شاهکار → ثبت احوال → decide → لاگ در `IdentityCheck` (دائمی، §۶.۲).
 *
 * این تابع خودش snapshot را روی `Personnel` نمی‌نویسد — هر context تصمیم می‌گیرد کِی و چطور
 * (مستقیم بعد از این فراخوانی، یا بعداً با `wasRecentlyVerified` وقتی OTP بین چک و اثر فاصله
 * می‌اندازد؛ بخش‌های ۷.۳ تا ۷.۶). این‌جا فقط چک می‌زند و لاگ می‌کند.
 */
import { db } from '@/lib/db'
import { normalizeNationalCode, toJalaliBirthDate } from '@atlas/kyc/utils'
import type { MobileOwnershipResult, NationalIdentityResult } from '@atlas/kyc'
import { getKycProvider } from './provider'
import { decideIdentity, type IdentityOutcome } from './decide'
import { isWithinRateLimit } from './rate-limit'
import { CONFIG_ERROR_CODES, notifyAdminsOfConfigError } from './notify-admin'
import { maskNationalCode } from './mask'

export type IdentityCheckContextValue = 'REGISTER' | 'REGISTER_RETIRED' | 'PROFILE' | 'MOBILE_CHANGE' | 'SHARE_PURCHASE' | 'ADMIN'
export type IdentityCheckKind = 'MOBILE_OWNERSHIP' | 'NATIONAL_IDENTITY'

export interface VerifyPersonnelInput {
  context: IdentityCheckContextValue
  /** فقط `shadow` یا `enforce` — caller وقتی تنظیمات `off` است اصلاً این تابع را صدا نمی‌زند */
  mode: 'shadow' | 'enforce'
  personnelId: string | null
  organizationId: string | null
  actorUserId: string | null
  ipAddress: string | null
  consent: boolean
  nationalCode: string
  mobile: string
  birthDate: string | Date
  /** برای تطبیق نام؛ `undefined` یعنی این context تطبیق نام نمی‌خواهد */
  recordFirstName?: string
  recordLastName?: string
  /** «قبلاً تأیید شده» — از `isMobileCurrent`/`isIdentityCurrent` رکورد خوانده می‌شود */
  mobileAlreadyCurrent?: boolean
  identityAlreadyCurrent?: boolean
  /** فقط مسیرهای بدون ورود و تغییر موبایل (§۷.۲) */
  rateLimit?: boolean
  /** پیش‌فرض هر دو؛ تغییر موبایل فقط شاهکار می‌خواهد */
  checks?: IdentityCheckKind[]
}

async function createLog(args: {
  organizationId: string | null
  personnelId: string | null
  context: IdentityCheckContextValue
  mode: 'shadow' | 'enforce'
  nationalCode: string
  mobile: string
  jalaliBirthDate: string
  consent: boolean
  actorUserId: string | null
  ipAddress: string | null
  type: IdentityCheckKind
  result: MobileOwnershipResult | NationalIdentityResult
}) {
  const { result } = args
  const base = {
    organizationId: args.organizationId,
    personnelId: args.personnelId,
    type: args.type,
    context: args.context,
    mode: args.mode,
    provider: result.meta.provider,
    nationalCode: args.nationalCode,
    mobile: args.mobile,
    birthDate: args.jalaliBirthDate,
    providerRequestId: result.meta.requestId ?? null,
    durationMs: result.meta.durationMs,
    consent: args.consent,
    actorUserId: args.actorUserId,
    ipAddress: args.ipAddress,
  }

  if (result.outcome === 'MATCHED') {
    if (args.type === 'NATIONAL_IDENTITY') {
      const person = (result as NationalIdentityResult & { outcome: 'MATCHED' }).person
      await db.identityCheck.create({
        data: {
          ...base,
          outcome: 'MATCHED',
          registryFirstName: person.firstName,
          registryLastName: person.lastName,
          registryFatherName: person.fatherName,
          registryAlive: person.isAlive,
        },
      })
    } else {
      await db.identityCheck.create({ data: { ...base, outcome: 'MATCHED' } })
    }
    return
  }
  if (result.outcome === 'NOT_MATCHED') {
    await db.identityCheck.create({ data: { ...base, outcome: 'NOT_MATCHED' } })
    return
  }
  if (result.outcome === 'INVALID_INPUT') {
    await db.identityCheck.create({ data: { ...base, outcome: 'INVALID_INPUT', errorCode: result.field ?? undefined, errorMessage: result.message } })
    return
  }
  if (result.outcome === 'PROVIDER_ERROR') {
    await db.identityCheck.create({ data: { ...base, outcome: 'PROVIDER_ERROR', errorCode: result.code, errorMessage: result.message } })
    if (CONFIG_ERROR_CODES.includes(result.code)) {
      await notifyAdminsOfConfigError(result.code, result.message).catch((err) =>
        console.error('notifyAdminsOfConfigError failed:', err),
      )
    }
  }
}

export async function verifyPersonnel(input: VerifyPersonnelInput): Promise<IdentityOutcome> {
  const checks = input.checks ?? ['MOBILE_OWNERSHIP', 'NATIONAL_IDENTITY']
  const wantMobile = checks.includes('MOBILE_OWNERSHIP')
  const wantIdentity = checks.includes('NATIONAL_IDENTITY')
  const nationalCode = normalizeNationalCode(input.nationalCode)
  const jalaliBirthDate = toJalaliBirthDate(input.birthDate)

  if (input.rateLimit) {
    const allowed = await isWithinRateLimit({ nationalCode, mobile: input.mobile, ipAddress: input.ipAddress })
    if (!allowed) {
      await db.identityCheck.create({
        data: {
          organizationId: input.organizationId,
          personnelId: input.personnelId,
          type: wantMobile ? 'MOBILE_OWNERSHIP' : 'NATIONAL_IDENTITY',
          context: input.context,
          outcome: 'SKIPPED_RATE_LIMIT',
          mode: input.mode,
          provider: process.env.ETEBAR_KYC_PROVIDER === 'mock' ? 'mock' : 'zohal',
          nationalCode,
          mobile: input.mobile,
          birthDate: jalaliBirthDate,
          consent: input.consent,
          actorUserId: input.actorUserId,
          ipAddress: input.ipAddress,
        },
      })
      console.warn(`identity: rate limited for ${maskNationalCode(nationalCode)}`)
      return { code: 'RATE_LIMITED' }
    }
  }

  const provider = getKycProvider()
  const logBase = {
    organizationId: input.organizationId,
    personnelId: input.personnelId,
    context: input.context,
    mode: input.mode,
    nationalCode,
    mobile: input.mobile,
    jalaliBirthDate,
    consent: input.consent,
    actorUserId: input.actorUserId,
    ipAddress: input.ipAddress,
  }

  let mobileResult: MobileOwnershipResult | undefined
  if (wantMobile && !input.mobileAlreadyCurrent) {
    mobileResult = await provider.checkMobileOwnership({ nationalCode, mobile: input.mobile })
    await createLog({ ...logBase, type: 'MOBILE_OWNERSHIP', result: mobileResult })
  }

  const mobileFailed = !!mobileResult && mobileResult.outcome !== 'MATCHED'

  let identityResult: NationalIdentityResult | undefined
  if (wantIdentity && !mobileFailed && !input.identityAlreadyCurrent) {
    identityResult = await provider.inquireNationalIdentity({ nationalCode, birthDate: input.birthDate })
    await createLog({ ...logBase, type: 'NATIONAL_IDENTITY', result: identityResult })
  }

  return decideIdentity({
    mobileResult,
    identityResult,
    recordFirstName: input.recordFirstName,
    recordLastName: input.recordLastName,
  })
}

/**
 * برای contextهایی که بین چک و اثر یک مرحلهٔ OTP فاصله می‌اندازد (REGISTER، REGISTER_RETIRED،
 * MOBILE_CHANGE) — به کلاینت اعتماد نمی‌شود؛ آخرین چک‌های `MATCHED` واقعی از دیتابیس خوانده
 * می‌شوند. `personnelId` را فقط وقتی رکورد از قبل (قبل از چک) وجود داشته پاس بدهید — برای
 * بازنشسته (REGISTER_RETIRED) رکورد *بعد* از چک ساخته می‌شود، پس لاگ آن personnelId ندارد.
 */
export interface RecentVerificationResult {
  verified: boolean
  registryFirstName?: string | null
  registryLastName?: string | null
  registryFatherName?: string | null
}

export async function wasRecentlyVerified(input: {
  personnelId?: string | null
  nationalCode: string
  mobile?: string
  jalaliBirthDate?: string
  context: IdentityCheckContextValue
  checks: IdentityCheckKind[]
  withinMinutes?: number
}): Promise<RecentVerificationResult> {
  const nationalCode = normalizeNationalCode(input.nationalCode)
  const since = new Date(Date.now() - (input.withinMinutes ?? 30) * 60 * 1000)

  const results = await Promise.all(
    input.checks.map((type) =>
      db.identityCheck.findFirst({
        where: {
          context: input.context,
          outcome: 'MATCHED',
          nationalCode,
          createdAt: { gte: since },
          ...(input.personnelId ? { personnelId: input.personnelId } : {}),
          type,
          ...(type === 'MOBILE_OWNERSHIP' && input.mobile ? { mobile: input.mobile } : {}),
          ...(type === 'NATIONAL_IDENTITY' && input.jalaliBirthDate ? { birthDate: input.jalaliBirthDate } : {}),
        },
        select: { id: true, registryFirstName: true, registryLastName: true, registryFatherName: true },
      }),
    ),
  )
  const identityRow = results.find((r, i) => input.checks[i] === 'NATIONAL_IDENTITY')
  return {
    verified: results.every((r) => r != null),
    registryFirstName: identityRow?.registryFirstName,
    registryLastName: identityRow?.registryLastName,
    registryFatherName: identityRow?.registryFatherName,
  }
}
