/**
 * استعلام دسته‌ای احراز هویت سهامداران قدیمی (SHAREHOLDER_REGISTER.md §۵.۴) — منطق مشترک سه
 * endpoint (`preview`/create/`next`). `Personnel` رابطهٔ Prisma به `Share` ندارد (فقط
 * `Share.personnelId` یکتا)، پس شناسایی سهامداران با دو کوئری جدا روی `Share`/`SharePurchase`
 * انجام می‌شود، نه join.
 */
import { db } from '@/lib/db'
import { isValidNationalCode } from '@atlas/kyc/utils'
import { getIdentityStatus, isIdentityCurrent, isMobileCurrent } from '../identity/status'
import { verifyPersonnel } from '../identity/verify-personnel'
import { applyVerifiedIdentity } from '../identity/apply-verification-db'
import { CONFIG_ERROR_CODES } from '../identity/notify-admin'

const BATCH_PAGE_SIZE = 10

type PersonnelRow = Awaited<ReturnType<typeof db.personnel.findMany>>[number]

/** سهامداران این سازمان: موجودی سهم مثبت یا خرید در انتظار تأیید (SHAREHOLDER_REGISTER.md §۵.۴) */
export async function loadShareholderCandidates(organizationId: string): Promise<PersonnelRow[]> {
  const [sharesWithQty, purchasesAwaiting] = await Promise.all([
    db.share.findMany({ where: { organizationId, quantity: { gt: 0 } }, select: { personnelId: true } }),
    db.sharePurchase.findMany({
      where: { status: 'AWAITING_APPROVAL', share: { organizationId } },
      select: { share: { select: { personnelId: true } } },
    }),
  ])
  const ids = new Set<string>([
    ...sharesWithQty.map((s) => s.personnelId),
    ...purchasesAwaiting.map((p) => p.share.personnelId),
  ])
  if (ids.size === 0) return []
  return db.personnel.findMany({ where: { id: { in: [...ids] }, deletedAt: null } })
}

function hasValidInput(p: PersonnelRow): boolean {
  return !!(p.nationalCode && isValidNationalCode(p.nationalCode) && p.birthDate && p.mobile)
}

/** آیا نتیجهٔ قبلی `MATCHED` برای همین کد ملی/موبایل یا کد ملی/تاریخ تولد قابل استفادهٔ دوباره است؟ */
async function isReusable(p: PersonnelRow): Promise<boolean> {
  if (!p.nationalCode) return false
  const [mobileMatch, identityMatch] = await Promise.all([
    isMobileCurrent(p)
      ? Promise.resolve(true)
      : db.identityCheck
          .findFirst({ where: { type: 'MOBILE_OWNERSHIP', outcome: 'MATCHED', reusedFromId: null, nationalCode: p.nationalCode, mobile: p.mobile ?? undefined } })
          .then((r) => !!r),
    isIdentityCurrent(p)
      ? Promise.resolve(true)
      : db.identityCheck
          .findFirst({ where: { type: 'NATIONAL_IDENTITY', outcome: 'MATCHED', reusedFromId: null, nationalCode: p.nationalCode, registryFirstName: { not: null } } })
          .then((r) => !!r),
  ])
  return mobileMatch && identityMatch
}

export interface IdentityBatchPreview {
  candidates: number
  alreadyVerified: number
  needIdentity: number
  needMobile: number
  reusable: number
  invalidInput: number
  estimatedProviderCalls: number
}

export async function previewIdentityBatch(organizationId: string): Promise<IdentityBatchPreview> {
  const candidates = await loadShareholderCandidates(organizationId)
  // NEEDS_REVIEW تصمیم مدیر می‌خواهد (اعمال نام ثبت احوال)، نه استعلام — در دسته شرکت نمی‌کند
  const needsVerification = candidates.filter((p) => getIdentityStatus(p) === 'UNVERIFIED')
  const validInput = needsVerification.filter(hasValidInput)
  const invalidInput = needsVerification.length - validInput.length

  const needIdentity = validInput.filter((p) => !isIdentityCurrent(p)).length
  const needMobile = validInput.filter((p) => !isMobileCurrent(p)).length

  let reusable = 0
  for (const p of validInput) {
    if (await isReusable(p)) reusable++
  }

  const estimatedProviderCalls = Math.max(0, needIdentity + needMobile - reusable)

  return {
    candidates: candidates.length,
    alreadyVerified: candidates.filter((p) => getIdentityStatus(p) === 'VERIFIED').length,
    needIdentity,
    needMobile,
    reusable,
    invalidInput,
    estimatedProviderCalls,
  }
}

export interface BatchStepResult {
  done: boolean
  /** دسته به‌خاطر خطای پیکربندی زحل متوقف شد (UNAUTHORIZED/FORBIDDEN/INSUFFICIENT_CREDIT/BAD_RESPONSE) */
  stoppedReason?: string
  batch: { id: string; status: string; total: number; processed: number; verified: number; failed: number; providerCalls: number }
}

/**
 * پردازش ۱۰ نفر بعدی این دسته. «قبلاً در همین دسته پردازش‌شده» با ردیف‌های `IdentityCheck`
 * (context=BATCH، بعد از `batch.createdAt`، همین سازمان) تشخیص داده می‌شود — بدون نیاز به
 * نگه‌داشتن فهرست شناسه‌ها روی خود `IdentityBatch`.
 */
/**
 * دو فراخوانی هم‌زمان `next` برای یک دسته (دابل‌کلیک، دو تب) همان صفحه را دو بار پردازش و دو بار
 * هزینه می‌کردند. اعتبار روی یک کانتینر on-prem اجرا می‌شود، پس قفل درون‌فرایندی کافی است.
 */
const runningBatches = new Set<string>()

export async function processNextBatchStep(batchId: string, actorUserId: string): Promise<BatchStepResult | null> {
  if (runningBatches.has(batchId)) return null
  runningBatches.add(batchId)
  try {
    return await processNextBatchStepUnlocked(batchId, actorUserId)
  } finally {
    runningBatches.delete(batchId)
  }
}

async function processNextBatchStepUnlocked(batchId: string, actorUserId: string): Promise<BatchStepResult | null> {
  const batch = await db.identityBatch.findUnique({ where: { id: batchId } })
  if (!batch || batch.status !== 'RUNNING') return null

  const candidates = await loadShareholderCandidates(batch.organizationId)
  // فقط UNVERIFIED: هر کدام حداقل یک ردیف BATCH می‌سازد، پس «touched» می‌شود و دسته قطعاً پیش می‌رود
  // (NEEDS_REVIEW بدون چک می‌ماند و قبلاً باعث حلقهٔ بی‌پایان روی همان صفحه می‌شد)
  const needsVerification = candidates.filter((p) => getIdentityStatus(p) === 'UNVERIFIED')

  const touchedRows = await db.identityCheck.findMany({
    where: { context: 'BATCH', organizationId: batch.organizationId, createdAt: { gte: batch.createdAt }, personnelId: { not: null } },
    select: { personnelId: true },
    distinct: ['personnelId'],
  })
  const touched = new Set(touchedRows.map((r) => r.personnelId))

  const remaining = needsVerification.filter((p) => !touched.has(p.id))
  const page = remaining.slice(0, BATCH_PAGE_SIZE)

  let verified = 0
  let failed = 0
  let providerCalls = 0

  for (const p of page) {
    if (!hasValidInput(p)) {
      // ورودی نامعتبر — بدون فراخوانی، مستقیم «نیازمند اصلاح» — یک ردیف لاگ برای ردیابی پیشرفت
      await db.identityCheck.create({
        data: {
          organizationId: batch.organizationId,
          personnelId: p.id,
          type: 'NATIONAL_IDENTITY',
          context: 'BATCH',
          outcome: 'INVALID_INPUT',
          mode: 'enforce',
          provider: process.env.ETEBAR_KYC_PROVIDER === 'mock' ? 'mock' : 'zohal',
          nationalCode: p.nationalCode ?? '',
          errorMessage: 'کد ملی، تاریخ تولد یا موبایل رکورد ناقص/نامعتبر است',
          actorUserId,
        },
      })
      failed++
      continue
    }

    const callStartedAt = new Date()
    const outcome = await verifyPersonnel({
      context: 'BATCH',
      mode: 'enforce',
      personnelId: p.id,
      organizationId: batch.organizationId,
      actorUserId,
      ipAddress: null,
      consent: true,
      nationalCode: p.nationalCode!,
      mobile: p.mobile!,
      birthDate: p.birthDate!,
      recordFirstName: p.firstName,
      recordLastName: p.lastName,
      continueAfterMobileFailure: true,
      rateLimit: false,
      mobileAlreadyCurrent: isMobileCurrent(p),
      identityAlreadyCurrent: isIdentityCurrent(p),
    })

    const realCalls = await db.identityCheck.count({
      where: { personnelId: p.id, createdAt: { gt: callStartedAt }, reusedFromId: null },
    })
    providerCalls += realCalls

    // خطای پیکربندی زحل (توکن/IP/شارژ) — ادامهٔ دسته فقط همه را «ناموفق» علامت می‌زند (§۵.۴)
    if (outcome.code === 'SERVICE_UNAVAILABLE' && CONFIG_ERROR_CODES.includes(outcome.kycErrorCode)) {
      const cancelled = await db.identityBatch.update({
        where: { id: batch.id },
        data: {
          processed: batch.processed + verified + failed,
          verified: batch.verified + verified,
          failed: batch.failed + failed,
          providerCalls: batch.providerCalls + providerCalls,
          status: 'CANCELLED',
          finishedAt: new Date(),
        },
      })
      return {
        done: true,
        stoppedReason: outcome.kycErrorCode,
        batch: {
          id: cancelled.id, status: cancelled.status, total: cancelled.total, processed: cancelled.processed,
          verified: cancelled.verified, failed: cancelled.failed, providerCalls: cancelled.providerCalls,
        },
      }
    }

    if (outcome.identityCheck.status === 'VERIFIED') {
      await applyVerifiedIdentity({
        personnel: p,
        actor: { id: actorUserId, email: '' },
        input: {
          nationalCode: p.nationalCode!,
          birthDate: p.birthDate!,
          mobile: outcome.mobileCheck.status === 'VERIFIED' ? p.mobile! : null,
          registry: outcome.identityCheck.registryPerson ?? null,
        },
      })
      verified++
    } else {
      if (outcome.code === 'NAME_MISMATCH') {
        await db.personnel.update({ where: { id: p.id }, data: { identityReviewStatus: 'NEEDS_REVIEW' } })
      }
      failed++
    }
  }

  const processed = batch.processed + page.length
  const isDone = remaining.length <= page.length

  const updated = await db.identityBatch.update({
    where: { id: batch.id },
    data: {
      processed,
      verified: batch.verified + verified,
      failed: batch.failed + failed,
      providerCalls: batch.providerCalls + providerCalls,
      status: isDone ? 'DONE' : 'RUNNING',
      finishedAt: isDone ? new Date() : null,
    },
  })

  return {
    done: isDone,
    batch: {
      id: updated.id,
      status: updated.status,
      total: updated.total,
      processed: updated.processed,
      verified: updated.verified,
      failed: updated.failed,
      providerCalls: updated.providerCalls,
    },
  }
}
