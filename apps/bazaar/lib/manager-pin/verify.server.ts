// فاز ۲۷ کارت ۳۱ — تأیید «کد عبور مدیریت» سر صندوق: قفل ۱۵ دقیقه‌ای، حلقهٔ تطبیق
// بدون نشت زمانی روی مدیرهای سازمان، و مجوز یک‌بارمصرف برای کارت ۲۰ (فاکتور).
//
// مرز خالص/db دقیقاً مثل lib/categories/move-subtree.server.ts: pinLockState تابعی
// خالص است (بی db، تست‌پذیر با آرایهٔ ساختگی)؛ selectRecentFailures/verifyManagerPin*/
// consumeApproval به db نیاز دارند و با `Db`/`Tx` از `@/lib/db` کار می‌کنند — همان نوع
// مشترکی که moveSubtree هم با آن `$transaction` می‌زند.
import { db, type Db, type Tx } from '@/lib/db'
import { toLatinDigits } from '@atlas/persian-text'
import { comparePin } from './hash'
import { PIN_LOCK_MINUTES, PIN_MAX_FAILURES } from './pin-policy'

export type ManagerPinLockScope = 'CASHIER' | 'ORGANIZATION'

/**
 * ✅ Q45 = الف (۰۴، ۱۴۰۵/۰۸/۲۴): شمارش قفل به‌ازای صندوق‌دار (attemptedById)، نه کل
 * سازمان. تا پاسخ Q45 این export عمداً `null` بود و route (پایین همین فایل، از طریق
 * `verifyManagerPin`) `503` فارسی می‌داد؛ آن شاخهٔ fail-closed و تستش عمداً نگه داشته
 * شده — پاسخ Q45 فقط همین یک خط را عوض کرد، نه یک migration یا شاخهٔ تازه.
 */
export const MANAGER_PIN_LOCK_SCOPE: ManagerPinLockScope | null = 'CASHIER' // Q45 = الف

// بکراند bcrypt(cost=۱۰) روی یک مقدار ثابت بی‌معنا («۰۰۰۰») — هرگز هش واقعی هیچ
// مدیری نیست. وقتی سازمان هیچ مدیر PIN‌داری ندارد، همین هش به comparePin داده
// می‌شود تا زمان پاسخ با حالتِ «مدیر هست ولی PIN غلط است» یکسان بماند؛ وگرنه پاسخِ
// سریعِ بی‌حلقه، خودش oracle می‌شود: «این فروشگاه هنوز هیچ مدیری با PIN ندارد».
const DUMMY_PIN_HASH = '$2b$10$0RoQQLDP2g94nuIyuSSpuevBfCLqGZGtAJ3QhcbW/vBp/nCFYC.36'

export type PinLockState = { locked: boolean; until: Date | null; remaining: number }

/**
 * خالص، بی db. `failures` باید از قبل (توسط caller — `selectRecentFailures`) به
 * «شکست‌های بعد از آخرین موفقیت» محدود شده باشد؛ این تابع خودش هم، دفاع دوم، فقط
 * شکست‌های داخل پنجرهٔ ۱۵ دقیقهٔ گذشتهٔ نسبت به `now` را می‌شمارد — اگر caller یک روز
 * باگ داشت، این تابع به‌تنهایی یک قفل بی‌پایان نمی‌سازد.
 *
 * ۵ شکستِ داخل پنجره ⟶ قفل تا ۱۵ دقیقه پس از **آخرین** شکست. مرز: در لحظهٔ دقیقِ
 * «۱۵ دقیقه پس از آخرین شکست»، دیگر قفل نیست (مقایسه با `<`، نه `<=`) — یعنی
 * «قفل تا» را شامل خودش نمی‌داند، همان لحظه باز می‌شود.
 */
export function pinLockState(failures: Date[], now: Date): PinLockState {
  const windowMs = PIN_LOCK_MINUTES * 60_000
  const recent = failures.filter((f) => now.getTime() - f.getTime() < windowMs)

  if (recent.length < PIN_MAX_FAILURES) {
    return { locked: false, until: null, remaining: PIN_MAX_FAILURES - recent.length }
  }

  const lastFailureAt = Math.max(...recent.map((f) => f.getTime()))
  const until = new Date(lastFailureAt + windowMs)
  const locked = now.getTime() < until.getTime()

  return locked ? { locked: true, until, remaining: 0 } : { locked: false, until: null, remaining: PIN_MAX_FAILURES }
}

/**
 * شکست‌های «بعد از آخرین تأییدِ موفق» در دامنهٔ `scope` (کارت ۳۰ دو index دقیقاً
 * برای همین دو شاخه گذاشته: `[organizationId, attemptedById, createdAt]` برای
 * CASHIER، `[organizationId, createdAt]` برای ORGANIZATION). پنجرهٔ ۱۵ دقیقه هم
 * همین‌جا اعمال می‌شود (دفاع اول؛ `pinLockState` دفاع دوم است).
 */
export async function selectRecentFailures(
  client: Db | Tx,
  scope: ManagerPinLockScope,
  organizationId: string,
  attemptedById: string,
  now: Date,
): Promise<Date[]> {
  const windowStart = new Date(now.getTime() - PIN_LOCK_MINUTES * 60_000)
  const scopeWhere = scope === 'CASHIER' ? { attemptedById } : {}

  const lastSuccess = await client.managerPinAttempt.findFirst({
    where: { organizationId, success: true, ...scopeWhere },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  })

  const since = lastSuccess && lastSuccess.createdAt > windowStart ? lastSuccess.createdAt : windowStart

  const failures = await client.managerPinAttempt.findMany({
    where: { organizationId, success: false, ...scopeWhere, createdAt: { gte: since } },
    select: { createdAt: true },
  })

  return failures.map((f) => f.createdAt)
}

async function matchManager(
  client: Db | Tx,
  organizationId: string,
  pin: string,
): Promise<{ id: string; name: string } | null> {
  const managers = await client.user.findMany({
    where: {
      organizationId,
      role: { in: ['ADMIN', 'SUPER_ADMIN'] },
      isActive: true,
      managerPinHash: { not: null },
    },
    select: { id: true, name: true, managerPinHash: true },
  })

  if (managers.length === 0) {
    await comparePin(pin, DUMMY_PIN_HASH)
    return null
  }

  // 🔴 بدون break: هر هش سنجیده می‌شود، حتی پس از یافتن تطبیق — وگرنه زمان پاسخ
  // نشان می‌دهد PIN به کدام مدیر (چندمین ردیف) خورده.
  let matched: { id: string; name: string } | null = null
  for (const manager of managers) {
    const isMatch = manager.managerPinHash != null && (await comparePin(pin, manager.managerPinHash))
    if (isMatch && !matched) matched = { id: manager.id, name: manager.name }
  }
  return matched
}

export type VerifyManagerPinInput = {
  organizationId: string
  attemptedById: string
  pin: string
  productId?: string | null
  batchId?: string | null
}

export type VerifyManagerPinResult =
  | { ok: true; approvalId: string; managerName: string; method: 'MANAGER_PIN'; at: Date }
  | { ok: false; status: 400; error: string; remaining: number }
  | { ok: false; status: 423; error: string; until: Date }
  | { ok: false; status: 503; error: string }

/**
 * هسته‌ی تأیید با `scope` صریح — کارت ۳۱ (route پایین) آن را از طریق
 * `verifyManagerPin` و `MANAGER_PIN_LOCK_SCOPE` صدا می‌زند؛ تست‌ها مستقیم با هر دو
 * مقدار `scope` صدا می‌زنند تا ثابت شود دو شاخه واقعاً دو رفتار متفاوت می‌دهند (Q45).
 *
 * قفل و نوشتن ردیف در یک `$transaction`: دو درخواست هم‌زمان نباید هر دو از چک قفل
 * رد شوند و هر دو یک شکستِ ششم را بی‌قفل بنویسند.
 */
export async function verifyManagerPinWithScope(
  client: Db,
  scope: ManagerPinLockScope,
  input: VerifyManagerPinInput,
  now: Date,
): Promise<VerifyManagerPinResult> {
  const pin = toLatinDigits(input.pin)

  return client.$transaction(async (tx: Tx): Promise<VerifyManagerPinResult> => {
    // (۱) چک قفل — بدون هیچ comparePin اگر قفل است.
    const failures = await selectRecentFailures(tx, scope, input.organizationId, input.attemptedById, now)
    const lock = pinLockState(failures, now)
    if (lock.locked && lock.until) {
      const remainingMinutes = Math.max(1, Math.ceil((lock.until.getTime() - now.getTime()) / 60_000))
      return {
        ok: false,
        status: 423,
        error: `کد عبور مدیریت پس از ${PIN_MAX_FAILURES} تلاش ناموفق قفل شده — ${remainingMinutes} دقیقهٔ دیگر دوباره تلاش کنید`,
        until: lock.until,
      }
    }

    // (۲) حلقهٔ تطبیق — بدون break.
    const matched = await matchManager(tx, input.organizationId, pin)

    // (۳) ثبت تلاش — در هر دو حالت (موفق/ناموفق)، چه مدیر PIN‌داری وجود داشته باشد چه نه.
    const attempt = await tx.managerPinAttempt.create({
      data: {
        organizationId: input.organizationId,
        attemptedById: input.attemptedById,
        matchedUserId: matched?.id ?? null,
        success: matched != null,
        productId: input.productId ?? null,
        batchId: input.batchId ?? null,
      },
    })

    if (!matched) {
      const remaining = Math.max(0, lock.remaining - 1)
      return { ok: false, status: 400, error: 'کد عبور مدیریت نادرست است', remaining }
    }

    return { ok: true, approvalId: attempt.id, managerName: matched.name, method: 'MANAGER_PIN', at: attempt.createdAt }
  })
}

/**
 * نقطهٔ ورود واقعی route: `scope` پیش‌فرض از `MANAGER_PIN_LOCK_SCOPE` می‌آید.
 * `options.scope` فقط برای تست است (`undefined` ≠ `null`: ندادنِ کلید یعنی «بدون
 * override، از ثابتِ واقعی بخوان»؛ دادنِ صریحِ `scope: null` یعنی «تزریق ۵۰۳ برای
 * تست» — این‌طوری از هم تفکیک می‌شوند، با همان ثابت `'CASHIER'` که Q45 نهایی کرد).
 */
export async function verifyManagerPin(
  input: VerifyManagerPinInput,
  options: { now?: Date; scope?: ManagerPinLockScope | null } = {},
): Promise<VerifyManagerPinResult> {
  const now = options.now ?? new Date()
  const scope: ManagerPinLockScope | null = options.scope !== undefined ? options.scope : MANAGER_PIN_LOCK_SCOPE

  if (scope === null) {
    return { ok: false, status: 503, error: 'قفل تأیید کد مدیریت هنوز پیکربندی نشده — پرسش Q45' }
  }

  return verifyManagerPinWithScope(db, scope, input, now)
}

export type ConsumeApprovalInput = {
  approvalId: string
  organizationId: string
  cashierUserId: string
  batchId: string | null
}

export type ConsumeApprovalResult = { ok: true; managerId: string; at: Date } | { ok: false; error: string }

// صندوق‌دار بین تأیید PIN و تکمیل پرداخت/ثبت فاکتور چند ثانیه فاصله دارد، نه چند
// ساعت — ۵ دقیقه فقط برای جلوگیری از مجوزهای یتیمِ قدیمی (برگهٔ باز ماندهٔ مرورگر) است.
const CONSUME_WINDOW_MINUTES = 5

const CONSUME_REJECT_MESSAGE = 'مجوز تأیید کد عبور مدیریت نامعتبر، مصرف‌شده یا منقضی است'

/**
 * مصرف یک‌بارمصرف مجوز — کارت ۲۰ این را **درون همان `$transaction` فاکتور** صدا
 * می‌زند (این تابع خودش تراکنش نمی‌سازد، `tx` را از caller می‌گیرد).
 *
 * 🔴 `updateMany` اتمیک با همهٔ شرط‌ها با هم (از جمله `consumedAt: null`) تنها راهی
 * است که مجوز را یک‌بارمصرف نگه می‌دارد؛ یک `findFirst` که شرط را چک کند و بعد یک
 * `update` جدا، زیر دو درخواست هم‌زمان (مثلاً دو تب باز، یا double-submit) هر دو
 * می‌توانند از `findFirst` رد شوند و هر دو موفق بشمارند. `count !== 1` یعنی رد —
 * نه ۰ (پیدا نشد/قبلاً مصرف شد/سازمان یا batchId جور نیست/منقضی) و نه حالتی که
 * بیش از یک ردیف بخورد (که با `id` یکتا اصلاً ممکن نیست، ولی شرط دقیقاً برای همین
 * روی `count` است، نه `> 0`).
 */
export async function consumeApproval(tx: Tx, input: ConsumeApprovalInput): Promise<ConsumeApprovalResult> {
  const now = new Date()
  const windowStart = new Date(now.getTime() - CONSUME_WINDOW_MINUTES * 60_000)

  const updated = await tx.managerPinAttempt.updateMany({
    where: {
      id: input.approvalId,
      organizationId: input.organizationId,
      success: true,
      consumedAt: null,
      attemptedById: input.cashierUserId,
      batchId: input.batchId,
      createdAt: { gte: windowStart },
    },
    data: { consumedAt: now },
  })

  if (updated.count !== 1) {
    return { ok: false, error: CONSUME_REJECT_MESSAGE }
  }

  // فقط خوانشِ پس از قفل‌شدنِ انحصاری ردیف (consumedAt همین الان ست شد) — این دیگر
  // check-then-act نیست، چون هیچ تصمیمی روی این خوانش گرفته نمی‌شود.
  const attempt = await tx.managerPinAttempt.findUnique({
    where: { id: input.approvalId },
    select: { matchedUserId: true },
  })

  if (!attempt?.matchedUserId) {
    // نباید اتفاق بیفتد: شرط بالا success=true را الزامی کرده و موفق همیشه matchedUserId دارد.
    return { ok: false, error: CONSUME_REJECT_MESSAGE }
  }

  return { ok: true, managerId: attempt.matchedUserId, at: now }
}
