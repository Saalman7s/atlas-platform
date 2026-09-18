// منطق حساب مالی (S1-N) — بخشی از «ردپای» ماژول finance، دقیقاً طبق الگوی
// lib/case/case-service.ts: منطق Prisma مستقیم در page/route ننویسیم، فقط از اینجا صدا بزنیم.
//
// دیدپذیری با can() نه شرط دستی روی roleKey (الگو: lib/case/case-service.ts خطوط ۳۴-۴۲):
// - finance.simple.manage   → حساب شخصی (طرح پایه‌ی وکیل مستقل و بالاتر)
// - accounting.integrated.manage → حساب دفتر و پرسنل (طرح پایه‌ی سرپرست و بالاتر)
// نکته: این سرویس مستقل از app/api/transactions/route.ts است (مالک آن نشست A است و
// دست نمی‌زنیم) — چون آن endpoint category/clientId/انتخاب عضو را پشتیبانی نمی‌کند.
import { TransactionType } from '@/lib/db'
import { db } from '@/lib/db'
import type { CurrentUser } from '@/lib/current-user'
import { can } from '@/lib/current-user'

export type FinanceScope = 'personal' | 'office'

/**
 * دامنه‌ی حساب قابل‌مشاهده‌ی کاربر جاری:
 * - office: سرپرست با accounting.integrated.manage — کل تراکنش‌های مؤسسه (دفتر + همه‌ی پرسنل)
 * - personal: هر عضو با finance.simple.manage — فقط تراکنش‌های خودش (membershipId خودش)
 * - null: هیچ‌کدام را ندارد (مثلاً کارآموز پایه) — صفحه باید ۴۰۳/پنهان باشد
 */
export async function getFinanceScope(user: CurrentUser): Promise<FinanceScope | null> {
  if (await can(user, 'accounting.integrated.manage')) return 'office'
  if (await can(user, 'finance.simple.manage')) return 'personal'
  return null
}

export type TransactionFilters = {
  type?: TransactionType
  category?: string
  clientId?: string
  /** فقط در دامنه‌ی office معنا دارد — فیلتر روی حساب یک عضو خاص دفتر */
  membershipId?: string
  /** بازه‌ی تاریخ — ISO date string (از JalaliDatePicker) */
  fromDate?: string
  toDate?: string
}

function buildDateRange(fromDate?: string, toDate?: string) {
  if (!fromDate && !toDate) return undefined
  const range: { gte?: Date; lte?: Date } = {}
  if (fromDate) range.gte = new Date(`${fromDate}T00:00:00`)
  if (toDate) range.lte = new Date(`${toDate}T23:59:59`)
  return range
}

/** فهرست تراکنش‌های قابل‌مشاهده‌ی کاربر — مرز تنانت + مرز دامنه (شخصی/دفتر) هر دو اینجا اعمال می‌شود. */
export async function listTransactions(user: CurrentUser, tenantId: string, filters: TransactionFilters = {}) {
  const scope = await getFinanceScope(user)
  if (!scope) throw new Error('FORBIDDEN')

  const where: Record<string, unknown> = { tenantId }

  if (scope === 'personal') {
    // خط قرمز دیدپذیری: حتی اگر کسی membershipId دیگری در فیلتر بفرستد، نادیده گرفته می‌شود.
    where.membershipId = user.membershipId
  } else if (filters.membershipId) {
    const member = await db.membership.findFirst({ where: { id: filters.membershipId, tenantId } })
    if (!member) throw new Error('INVALID_MEMBER')
    where.membershipId = filters.membershipId
  }

  if (filters.type) where.type = filters.type
  if (filters.category) where.category = filters.category
  if (filters.clientId) where.clientId = filters.clientId
  const dateRange = buildDateRange(filters.fromDate, filters.toDate)
  if (dateRange) where.occurredAt = dateRange

  return db.transaction.findMany({
    where,
    orderBy: { occurredAt: 'desc' },
    include: {
      client: { select: { id: true, fullName: true } },
      case: { select: { id: true, caseNumber: true } },
      membership: { include: { user: { select: { id: true, fullName: true } } } },
    },
  })
}

export type CreateFinanceTransactionInput = {
  type: TransactionType
  amount: number
  description?: string
  category?: string
  clientId?: string
  caseId?: string
  /** فقط سرپرست (دامنه‌ی office) می‌تواند برای عضو دیگری ثبت کند؛ در غیر این صورت نادیده گرفته می‌شود. */
  membershipId?: string
}

/** ثبت تراکنش جدید در حساب مالی — با category/clientId (برخلاف POST /api/transactions که این دو را ندارد). */
export async function createFinanceTransaction(
  user: CurrentUser,
  tenantId: string,
  input: CreateFinanceTransactionInput,
) {
  const scope = await getFinanceScope(user)
  if (!scope || !user.membershipId) throw new Error('FORBIDDEN')

  let membershipId = user.membershipId
  if (scope === 'office' && input.membershipId && input.membershipId !== user.membershipId) {
    const member = await db.membership.findFirst({ where: { id: input.membershipId, tenantId } })
    if (!member) throw new Error('INVALID_MEMBER')
    membershipId = member.id
  }

  if (input.clientId) {
    const client = await db.client.findFirst({ where: { id: input.clientId, tenantId } })
    if (!client) throw new Error('INVALID_CLIENT')
  }
  if (input.caseId) {
    const record = await db.case.findFirst({ where: { id: input.caseId, tenantId } })
    if (!record) throw new Error('INVALID_CASE')
  }

  return db.transaction.create({
    data: {
      tenantId,
      membershipId,
      caseId: input.caseId || undefined,
      clientId: input.clientId || undefined,
      category: input.category || undefined,
      type: input.type,
      amount: input.amount,
      description: input.description,
    },
    include: {
      client: { select: { id: true, fullName: true } },
      case: { select: { id: true, caseNumber: true } },
      membership: { include: { user: { select: { id: true, fullName: true } } } },
    },
  })
}

/** فهرست اعضای دفتر — فقط دامنه‌ی office، برای انتخاب‌گر «حساب کدام عضو» و ثبت تراکنش برای دیگران. */
export async function listOfficeMembers(user: CurrentUser, tenantId: string) {
  const scope = await getFinanceScope(user)
  if (scope !== 'office') throw new Error('FORBIDDEN')

  return db.membership.findMany({
    where: { tenantId },
    include: { user: { select: { id: true, fullName: true, mobile: true } } },
    orderBy: { createdAt: 'asc' },
  })
}
