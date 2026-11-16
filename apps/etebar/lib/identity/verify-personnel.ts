/**
 * Orchestrator احراز هویت (سند IDENTITY_VERIFICATION.md §۷.۲): rate limit → «قبلاً تأیید شده؟»
 * → شاهکار → ثبت احوال → decide → لاگ در `IdentityCheck` (دائمی، §۶.۲).
 *
 * این تابع خودش snapshot را روی `Personnel` نمی‌نویسد — هر context تصمیم می‌گیرد کِی و چطور
 * (مستقیم با `verifiedPersonnelData`، یا بعداً با `wasRecentlyVerified` وقتی OTP بین چک و اثر فاصله
 * می‌اندازد؛ بخش‌های ۷.۳ تا ۷.۶). این‌جا فقط چک می‌زند و لاگ می‌کند.
 *
 * **استفادهٔ دوباره (تصمیم ۵):** اگر همین کد ملی+موبایل (شاهکار) یا کد ملی+تاریخ تولد (ثبت احوال)
 * قبلاً در هر contextی `MATCHED` شده، provider دوباره صدا زده نمی‌شود؛ یک ردیف با `reusedFromId`
 * ثبت می‌شود تا `wasRecentlyVerified` و ممیزی همان مسیر را ببینند. بدون این، کسی که ثبت‌نام را بعد
 * از مرحلهٔ ۱ رها کند و دوباره شروع کند، هر بار دو فراخوانی پولی می‌سوزاند.
 *
 * **تطبیق نام (ثبت احوال مرجع است):** فقط وقتی رکوردِ از پیش موجود کد ملیِ خودش را **ندارد** و کد
 * ملی از ورودی کاربر آمده، نام ثبت احوال باید با نام رکورد بخواند — تنها حالتی که کسی می‌تواند با
 * کد ملی خودش رکورد همکار را claim کند. اگر رکورد همین کد ملی را از قبل دارد (یا رکوردی نیست)،
 * شاهکار+ثبت احوال هویت را ثابت کرده و اختلاف نام (مثلاً «سید» یا غلط تایپی لیست) با نام ثبت احوال
 * اصلاح می‌شود، نه «نیازمند بررسی».
 */
import { db } from '@/lib/db'
import { normalizeNationalCode, toJalaliBirthDate } from '@atlas/kyc/utils'
import type { MobileOwnershipResult, NationalIdentityResult, RegistryPerson } from '@atlas/kyc'
import { getKycProvider } from './provider'
import { decideIdentity, type IdentityOutcome } from './decide'
import { isWithinRateLimit } from './rate-limit'
import { CONFIG_ERROR_CODES, notifyAdminsOfConfigError } from './notify-admin'
import { maskNationalCode } from './mask'

// ETB-M15-06 تصمیم ۴ — «انتقال حساب» (پرسنلِ از قبل ثبت‌نام‌کرده که موبایل/سیم‌کارت قبلی را از
// دست داده و با شماره‌ی تازه دوباره از step-1 وارد می‌شود) از همین context=REGISTER رد می‌شود؛
// enum دیتابیسِ `IdentityCheckContext` مقدار جدا برایش ندارد (از migration بی‌دلیل پرهیز شد —
// ردیف `IdentityCheck` با همان `personnelId` در لاگ کافی برای ممیزی ردگیری این رویداد است).
export type IdentityCheckContextValue = 'REGISTER' | 'REGISTER_RETIRED' | 'PROFILE' | 'MOBILE_CHANGE' | 'SHARE_PURCHASE' | 'ADMIN' | 'BATCH'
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
  /**
   * رفع بن‌بست §۵.۱ سند SHAREHOLDER_REGISTER.md — پیش‌فرض `false` (رفتار فعلی ثبت‌نام،
   * short-circuit با اولین شکست شاهکار، بدون تغییر). `true` برای PROFILE/ADMIN/BATCH/
   * SHARE_PURCHASE: حتی اگر شاهکار رد شود، ثبت احوال هم اجرا می‌شود — تا سهامداری که سیم‌کارتش
   * منتقل شده بتواند snapshot هویتش را جدا از موبایل تأیید کند (نتیجه در `identityCheck`/
   * `mobileCheck` خروجی).
   */
  continueAfterMobileFailure?: boolean
  /**
   * ETB-M24 — دکمهٔ «استعلام مجدد» پنل مدیر، بعد از دیالوگ تأیید صریح: استفادهٔ دوباره از نتیجهٔ
   * قبلی (بالا، «تصمیم ۵») را برای **این فراخوانی** خاموش می‌کند تا هر دو چکی که `caller` می‌خواهد
   * واقعاً دوباره از provider پرسیده شوند، حتی اگر قبلاً همین کد ملی/موبایل/تاریخ تولد `MATCHED`
   * بود. فقط مسیر مدیر این را پاس می‌دهد؛ بقیهٔ callerها آن را نمی‌فرستند، پس استفادهٔ دوبارهٔ
   * خودکار (رایگان) برایشان بدون تغییر می‌ماند — یک چکِ تأییدشده هرگز به این شکل دوباره پولی
   * نمی‌شود مگر با همین کلید و تأیید صریح مدیر.
   */
  force?: boolean
}

/** نتیجهٔ مستقل هر نیمه — برای نوشتن snapshot هویت جدا از snapshot موبایل (§۵.۱) */
export interface IdentityHalfResult {
  status: 'VERIFIED' | 'FAILED' | 'SKIPPED'
  registryPerson?: RegistryPerson
}
export interface MobileHalfResult {
  status: 'VERIFIED' | 'NOT_OWNED' | 'FAILED' | 'SKIPPED'
}

/**
 * `code`/بقیهٔ فیلدها دقیقاً همان `IdentityOutcome` قبلی‌اند (اولویت شاهکار→ثبت‌احوال، بدون تغییر
 * برای callerهایی که فقط `.code` را می‌خوانند). `identityCheck`/`mobileCheck` جزئیات جداست —
 * caller با `continueAfterMobileFailure` از این‌ها برای نوشتن snapshot استفاده می‌کند.
 */
export type VerifyPersonnelResult = IdentityOutcome & {
  identityCheck: IdentityHalfResult
  mobileCheck: MobileHalfResult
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
  reusedFromId?: string
}) {
  const { result } = args
  const base = {
    reusedFromId: args.reusedFromId ?? null,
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

export async function verifyPersonnel(input: VerifyPersonnelInput): Promise<VerifyPersonnelResult> {
  const checks = input.checks ?? ['MOBILE_OWNERSHIP', 'NATIONAL_IDENTITY']
  const wantMobile = checks.includes('MOBILE_OWNERSHIP')
  const wantIdentity = checks.includes('NATIONAL_IDENTITY')
  const nationalCode = normalizeNationalCode(input.nationalCode)
  const jalaliBirthDate = toJalaliBirthDate(input.birthDate)

  const provider = getKycProvider()
  // ETB-M24: `force` هم همین جستجو را خاموش می‌کند — نه از نتیجهٔ قبلی استفاده می‌شود، نه از
  // mobileAlreadyCurrent/identityAlreadyCurrent؛ provider واقعاً دوباره صدا زده می‌شود (پایین‌تر)
  const priorMobileMatch = wantMobile && !input.mobileAlreadyCurrent && !input.force
    ? await db.identityCheck.findFirst({
        where: { type: 'MOBILE_OWNERSHIP', outcome: 'MATCHED', reusedFromId: null, provider: provider.name, nationalCode, mobile: input.mobile },
        orderBy: { createdAt: 'desc' },
      })
    : null
  const priorIdentityMatch = wantIdentity && !input.identityAlreadyCurrent && !input.force
    ? await db.identityCheck.findFirst({
        where: {
          type: 'NATIONAL_IDENTITY', outcome: 'MATCHED', reusedFromId: null, provider: provider.name, nationalCode,
          birthDate: jalaliBirthDate, registryFirstName: { not: null }, registryLastName: { not: null },
        },
        orderBy: { createdAt: 'desc' },
      })
    : null
  const needsMobileCall = wantMobile && !input.mobileAlreadyCurrent && !priorMobileMatch
  const needsIdentityCall = wantIdentity && !input.identityAlreadyCurrent && !priorIdentityMatch

  // محدودیت فقط وقتی واقعاً فراخوانی پولی در راه است — تلاش دوباره با نتیجهٔ قبلی رد نمی‌شود
  if (input.rateLimit && (needsMobileCall || needsIdentityCall)) {
    const allowed = await isWithinRateLimit({ nationalCode, mobile: input.mobile })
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
      return { code: 'RATE_LIMITED', identityCheck: { status: 'SKIPPED' }, mobileCheck: { status: 'SKIPPED' } }
    }
  }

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
  if (priorMobileMatch) {
    mobileResult = { outcome: 'MATCHED', meta: reusedMeta(priorMobileMatch) }
    await createLog({ ...logBase, type: 'MOBILE_OWNERSHIP', result: mobileResult, reusedFromId: priorMobileMatch.id })
  } else if (needsMobileCall) {
    mobileResult = await provider.checkMobileOwnership({ nationalCode, mobile: input.mobile })
    await createLog({ ...logBase, type: 'MOBILE_OWNERSHIP', result: mobileResult })
  }

  const mobileFailed = !!mobileResult && mobileResult.outcome !== 'MATCHED'
  // بن‌بست §۵.۱: پیش‌فرض رفتار فعلی (شکست شاهکار → ثبت احوال اصلاً اجرا نمی‌شود، همان short-circuit
  // ثبت‌نام). با continueAfterMobileFailure، ثبت احوال حتی بعد از شکست شاهکار هم اجرا می‌شود.
  const identityBlockedByMobile = mobileFailed && !input.continueAfterMobileFailure

  let identityResult: NationalIdentityResult | undefined
  if (!identityBlockedByMobile && priorIdentityMatch) {
    identityResult = {
      outcome: 'MATCHED',
      person: {
        nationalCode,
        firstName: priorIdentityMatch.registryFirstName!,
        lastName: priorIdentityMatch.registryLastName!,
        fatherName: priorIdentityMatch.registryFatherName,
        isAlive: priorIdentityMatch.registryAlive,
      },
      meta: reusedMeta(priorIdentityMatch),
    }
    await createLog({ ...logBase, type: 'NATIONAL_IDENTITY', result: identityResult, reusedFromId: priorIdentityMatch.id })
  } else if (!identityBlockedByMobile && needsIdentityCall) {
    identityResult = await provider.inquireNationalIdentity({ nationalCode, birthDate: input.birthDate })
    await createLog({ ...logBase, type: 'NATIONAL_IDENTITY', result: identityResult })
  }

  const nameMustMatch = await recordNameMustMatch(input.personnelId, nationalCode)
  const recordFirstName = nameMustMatch ? input.recordFirstName : undefined
  const recordLastName = nameMustMatch ? input.recordLastName : undefined

  // نتیجهٔ ترکیبی — همان اولویت/short-circuit قبلی، بدون تغییر رفتار برای callerهای فعلی
  const combined = decideIdentity({ mobileResult, identityResult, recordFirstName, recordLastName })

  // نتیجهٔ مستقل ثبت احوال (بدون در نظر گرفتن نتیجهٔ شاهکار) — برای نوشتن snapshot هویت جدا
  const identityOnly = decideIdentity({ identityResult, recordFirstName, recordLastName })
  const identityCheck: IdentityHalfResult =
    identityResult === undefined
      ? { status: 'SKIPPED' }
      : identityOnly.code === 'VERIFIED'
        ? { status: 'VERIFIED', registryPerson: identityOnly.registryPerson }
        : { status: 'FAILED' }

  const mobileCheck: MobileHalfResult = !mobileResult
    ? { status: 'SKIPPED' }
    : mobileResult.outcome === 'MATCHED'
      ? { status: 'VERIFIED' }
      : mobileResult.outcome === 'NOT_MATCHED'
        ? { status: 'NOT_OWNED' }
        : { status: 'FAILED' }

  return { ...combined, identityCheck, mobileCheck }
}

function reusedMeta(row: { provider: string; providerRequestId: string | null }): MobileOwnershipResult['meta'] {
  return { provider: row.provider as 'zohal' | 'mock', requestId: row.providerRequestId ?? undefined, durationMs: 0 }
}

/** بالای فایل توضیح داده شده: فقط رکورد موجودِ بدون همین کد ملی باید نامش با ثبت احوال بخواند */
async function recordNameMustMatch(personnelId: string | null, nationalCode: string): Promise<boolean> {
  if (!personnelId) return false
  const record = await db.personnel.findUnique({ where: { id: personnelId }, select: { nationalCode: true } })
  if (!record) return false
  return !record.nationalCode || normalizeNationalCode(record.nationalCode) !== nationalCode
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
