// فاز ۲۴ گام ۲ / کارت ۱۵ — کمک‌کننده‌های مشترک بین endpointهای سند حسابداری.
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (کارت ۱۵)
//
// 🔴 این فایل فقط داخل apps/bazaar/app/api/journal-entries/** است — منطق خالص (تعادل،
// گذار وضعیت، شماره‌گذاری، سند اصلاحی) مال کارت ۱۳ است (apps/bazaar/lib/accounting/**)
// و این‌جا فقط import می‌شود، دوباره نوشته نمی‌شود.
import type { Prisma, $Enums } from '@prisma/bazaar-client'
import type { Tx } from '@/lib/db'
import { checkBalanceAgainstNature, natureDirection } from '@/lib/accounting/nature'
import { nextEntryNumber } from '@/lib/accounting/journal/numbering'

type AccountNature = $Enums.AccountNature

/**
 * خطای اعتبارسنجی/تعارضی که باید داخل یک `$transaction` (پس از رول‌بک خودکار Prisma)
 * به یک `NextResponse` با `status` مشخص تبدیل شود — الگوی throw-inside-tx/catch-in-route،
 * تا منطق تراکنش با return زودهنگام آلوده نشود.
 */
export class ApiValidationError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiValidationError'
    this.status = status
  }
}

// ─── سریال‌سازی BigInt (ت۱۸ «مهم» ۳ + تلهٔ ۲) ────────────────────────────────
// NextResponse.json → JSON.stringify روی BigInt throw می‌کند. نگاشت صریح، فقط همین
// چهار فیلد (debit/credit/totalDebit/totalCredit) — نه patch سراسری JSON.stringify.

/** جمع‌های سند (`totalDebit`/`totalCredit`) را به رشته تبدیل می‌کند. */
export function serializeEntryAmounts<T extends { totalDebit: bigint; totalCredit: bigint }>(
  entry: T,
): Omit<T, 'totalDebit' | 'totalCredit'> & { totalDebit: string; totalCredit: string } {
  return { ...entry, totalDebit: entry.totalDebit.toString(), totalCredit: entry.totalCredit.toString() }
}

/**
 * مبلغ ردیف (`debit`/`credit`) را به رشته تبدیل می‌کند. `exchangeRate`/`foreignAmount`
 * هم Decimal اند (ت۲۱) — Prisma.Decimal خودش toJSON دارد و throw نمی‌کند، ولی برای
 * یکدستی پاسخ (همه‌چیز رشته، نه یک Decimal با toJSON پنهان) این‌جا هم صریح رشته می‌شوند.
 */
export function serializeLineAmounts<
  T extends { debit: bigint; credit: bigint; exchangeRate: Prisma.Decimal | null; foreignAmount: Prisma.Decimal | null },
>(
  line: T,
): Omit<T, 'debit' | 'credit' | 'exchangeRate' | 'foreignAmount'> & {
  debit: string
  credit: string
  exchangeRate: string | null
  foreignAmount: string | null
} {
  return {
    ...line,
    debit: line.debit.toString(),
    credit: line.credit.toString(),
    exchangeRate: line.exchangeRate === null ? null : line.exchangeRate.toString(),
    foreignAmount: line.foreignAmount === null ? null : line.foreignAmount.toString(),
  }
}

// ─── تولید شمارهٔ سند بدون تکرار زیر همزمانی (ت۲۸، «مهم» ۵) ──────────────────
// الگو: apps/bazaar/lib/generate-sku.ts (pg_advisory_xact_lock + MAX داخل تراکنش) —
// چهارمین‌بار در این پروژه. آن فایل مال کارت دیگری است (lib/) پس این‌جا با کلید قفل
// جدا (per book-set + fiscal-year) دوباره نوشته می‌شود، نه import.
//
// چرا قفل مشورتی، نه صرفاً یک findMany بی‌قفل + retry روی P2002: `FOR UPDATE` روی نتیجهٔ
// SELECT هیچ سطری را برای دو تراکنشی که هم‌زمان *اولین* سند یک دفتر/دوره را می‌سازند
// قفل نمی‌کند (سطری برای قفل‌کردن وجود ندارد) — قفل مشورتی per-(bookSetId,
// fiscalYearId) این حالت را هم می‌بندد، و رشتهٔ منبع «بیشینه+۱» (nextEntryNumber کارت
// ۱۳) هم داخل همان قفل خوانده می‌شود.
export async function generateEntryNumber(tx: Tx, bookSetId: string, fiscalYearId: string): Promise<string> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${bookSetId} || '-' || ${fiscalYearId} || '-journal-entry-number'))`

  const existing = await tx.journalEntry.findMany({
    where: { bookSetId, fiscalYearId },
    select: { number: true },
  })
  return nextEntryNumber(existing.map((row) => row.number))
}

// ─── اعتبارسنجی ارجاع‌های ردیف («مهم» ۹) ─────────────────────────────────────

export interface LineReferenceInput {
  accountId: string
  costCenterId?: string | null
  subsidiaries: readonly { subsidiaryTypeId: string; subsidiaryAccountId: string }[]
}

export interface AccountInfo {
  id: string
  code: string
  name: string
  level: $Enums.AccountLevel
  nature: AccountNature
}

export type LineReferenceValidation =
  | { ok: true; accountsById: Map<string, AccountInfo> }
  | { ok: false; message: string }

/**
 * accountId باید حساب همین سازمان و سطح MOIN/TAFSILI باشد (ثبت روی گروه/کل غلط
 * حسابداری است) · costCenterId باید مرکز هزینهٔ همین سازمان باشد · هر subsidiaryTypeId
 * روی ردیف باید در AccountSubsidiaryBinding همان حساب مجاز باشد، و اگر isRequired بود
 * و نیامده بود رد می‌شود. همه با کوئری‌های دسته‌ای (batched) — نه N+1 به‌ازای هر ردیف.
 */
export async function validateLineReferences(
  tx: Tx,
  organizationId: string,
  lines: readonly LineReferenceInput[],
): Promise<LineReferenceValidation> {
  const accountIds = [...new Set(lines.map((line) => line.accountId))]
  const accounts = await tx.account.findMany({
    where: { id: { in: accountIds }, organizationId },
    select: { id: true, code: true, name: true, level: true, nature: true },
  })
  const accountsById = new Map(accounts.map((account) => [account.id, account]))

  for (const line of lines) {
    const account = accountsById.get(line.accountId)
    if (!account) return { ok: false, message: 'شناسهٔ حساب نامعتبر است یا متعلق به این سازمان نیست' }
    if (account.level !== 'MOIN' && account.level !== 'TAFSILI') {
      return { ok: false, message: `ثبت سند روی حساب «${account.name}» مجاز نیست — فقط سطح معین یا تفصیلی` }
    }
  }

  const costCenterIds = [
    ...new Set(lines.map((line) => line.costCenterId).filter((id): id is string => id !== null && id !== undefined)),
  ]
  if (costCenterIds.length > 0) {
    const costCenters = await tx.costCenter.findMany({
      where: { id: { in: costCenterIds }, organizationId },
      select: { id: true },
    })
    const costCenterIdSet = new Set(costCenters.map((c) => c.id))
    for (const id of costCenterIds) {
      if (!costCenterIdSet.has(id)) return { ok: false, message: 'شناسهٔ مرکز هزینه نامعتبر است یا متعلق به این سازمان نیست' }
    }
  }

  const bindings = await tx.accountSubsidiaryBinding.findMany({
    where: { accountId: { in: accountIds } },
    select: { accountId: true, subsidiaryTypeId: true, isRequired: true },
  })
  const bindingsByAccount = new Map<string, { subsidiaryTypeId: string; isRequired: boolean }[]>()
  for (const binding of bindings) {
    const list = bindingsByAccount.get(binding.accountId) ?? []
    list.push(binding)
    bindingsByAccount.set(binding.accountId, list)
  }

  const subsidiaryAccountIds = [...new Set(lines.flatMap((line) => line.subsidiaries.map((s) => s.subsidiaryAccountId)))]
  const subsidiaryAccounts =
    subsidiaryAccountIds.length > 0
      ? await tx.subsidiaryAccount.findMany({
          where: { id: { in: subsidiaryAccountIds }, organizationId },
          select: { id: true, subsidiaryTypeId: true },
        })
      : []
  const subsidiaryAccountsById = new Map(subsidiaryAccounts.map((s) => [s.id, s]))

  for (const line of lines) {
    const account = accountsById.get(line.accountId)!
    const accountBindings = bindingsByAccount.get(line.accountId) ?? []
    const bindingByType = new Map(accountBindings.map((b) => [b.subsidiaryTypeId, b]))

    for (const subsidiary of line.subsidiaries) {
      if (!bindingByType.has(subsidiary.subsidiaryTypeId)) {
        return { ok: false, message: `این بُعد تفصیلی برای حساب «${account.name}» مجاز نیست` }
      }
      const subsidiaryAccount = subsidiaryAccountsById.get(subsidiary.subsidiaryAccountId)
      if (!subsidiaryAccount || subsidiaryAccount.subsidiaryTypeId !== subsidiary.subsidiaryTypeId) {
        return { ok: false, message: 'شناسهٔ حساب تفصیلی نامعتبر است' }
      }
    }

    const providedTypeIds = new Set(line.subsidiaries.map((s) => s.subsidiaryTypeId))
    const missingRequired = accountBindings.find((b) => b.isRequired && !providedTypeIds.has(b.subsidiaryTypeId))
    if (missingRequired) {
      return { ok: false, message: `حساب «${account.name}» به یک تفصیلی الزامی نیاز دارد که وارد نشده` }
    }
  }

  return { ok: true, accountsById }
}

// ─── کنترل ماهیت («مهم» ۶، ت۱۳/ت۱۶) ──────────────────────────────────────────

export interface NatureCheckLine {
  accountId: string
  debit: bigint
  credit: bigint
}

export type NatureCheckOutcome = { blocked: false; warnings: string[] } | { blocked: true; message: string }

/**
 * برای هر حساب لمس‌شده در `lines`، مانده‌ی بعد از این سند (مانده‌ی موجود در همین
 * دفتر/سازمان + اثر خالص این سند) محاسبه و به `checkBalanceAgainstNature` کارت ۱۳ داده
 * می‌شود. `excludeEntryId` برای PATCH و گذار به FINALIZED: ردیف‌های *خودِ* همین سند از
 * «مانده‌ی موجود» کنار گذاشته می‌شوند تا با اثر خالص `lines` (که خودش جایگزین آن‌هاست)
 * دوبار شمرده نشوند — برای POST مقدار `undefined` است چون سند هنوز ردیفی در دیتابیس ندارد.
 */
export async function checkLinesAgainstNature(
  tx: Tx,
  organizationId: string,
  bookSetId: string,
  lines: readonly NatureCheckLine[],
  accountsById: ReadonlyMap<string, Pick<AccountInfo, 'code' | 'name' | 'nature'>>,
  excludeEntryId?: string,
): Promise<NatureCheckOutcome> {
  const warnings: string[] = []
  const accountIds = [...new Set(lines.map((line) => line.accountId))]

  for (const accountId of accountIds) {
    const account = accountsById.get(accountId)
    if (!account) continue
    // NONE هیچ جهتی ندارد — کوئری مانده حتی لازم نیست (ت۱۶: natureDirection منبع واحد).
    if (natureDirection(account.nature) === null) continue

    const existing = await tx.journalLine.aggregate({
      where: {
        accountId,
        organizationId,
        bookSetId,
        ...(excludeEntryId ? { journalEntryId: { not: excludeEntryId } } : {}),
      },
      _sum: { debit: true, credit: true },
    })
    const existingDebit = existing._sum.debit ?? BigInt(0)
    const existingCredit = existing._sum.credit ?? BigInt(0)

    let netDebit = BigInt(0)
    let netCredit = BigInt(0)
    for (const line of lines) {
      if (line.accountId !== accountId) continue
      netDebit += line.debit
      netCredit += line.credit
    }

    const balanceAfter = existingDebit - existingCredit + (netDebit - netCredit)
    const result = checkBalanceAgainstNature({ nature: account.nature, balance: balanceAfter })
    if (result.ok) continue

    const message = `${result.message} — حساب «${account.name}» (کد ${account.code})`
    if (result.severity === 'BLOCK') return { blocked: true, message }
    warnings.push(message)
  }

  return { blocked: false, warnings }
}
