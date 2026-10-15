// لاگ ممیزی کنسول — append-only، سه لایه (DESIGN.md §۳ T7، schema.prisma
// کامنت مدل ConsoleAuditLog). هر درخواست کنسول (خواندن هم) یک سطر اینجا.
//
// 🔴 هیچ‌وقت argv/payload نباید کد OTP یا توکن unlock را حمل کند — مسئولیت
// صدا زننده است؛ این فایل چیزی را «پنهان» نمی‌کند، فقط عیناً ثبت می‌کند.
import { createHash } from 'crypto'
import { db } from '@/lib/db'

export type ConsoleAuditResult = 'OK' | 'DENY' | 'ERROR'

export interface ConsoleAuditInput {
  actorUserId: string
  actorIp?: string | null
  userAgent?: string | null
  station?: string | null
  sessionShortId?: string | null
  sessionName?: string | null
  /** NONCE · UNLOCK_SEND · UNLOCK_OK · UNLOCK_DENY · DEVICE_ENROLL · READ · MESSAGE · STOP · ... */
  verb: string
  /** آرگومان‌های بی‌خطر فعل — هرگز کد/توکن */
  argv?: Record<string, unknown>
  result: ConsoleAuditResult
}

const GENESIS = 'genesis'

function canonicalJson(value: unknown): string {
  // یک‌شکل‌سازی ترتیب کلیدها — بی این، rowHash با ترتیب فیلدهای JS متفاوت می‌شد
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map((v) => canonicalJson(v)).join(',')}]`
  const obj = value as Record<string, unknown>
  const keys = Object.keys(obj).sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`
}

/**
 * یک سطر لاگ append-only ثبت می‌کند: prevHash از آخرین سطر بر مبنای `seq`
 * (genesis اگر جدول خالی است)، rowHash = sha256(prevHash + canonicalJson(سطر بی‌هش)).
 *
 * سخت‌تر از چیزی که کارت خواسته بود: find+create داخل یک تراکنش با
 * pg_advisory_xact_lock، وگرنه دو درخواست هم‌زمان می‌توانند هر دو همان
 * prevHash را بخوانند و زنجیره را دوشاخه کنند — کارت این را نگفته بود ولی
 * بی آن تست ۶ («prevHash هر سطر = rowHash قبلی») زیر بار هم‌زمانی می‌شکند.
 *
 * 🔴 سنجیده (تأییدکننده‌ی مستقل، کارت ۲۹): نسخه‌ی اول همین تابع `at = new
 * Date()` را بیرون از تراکنش/قفل می‌ساخت و پیشینه را با `ORDER BY at DESC`
 * پیدا می‌کرد — ترتیب ساعتِ تولید `at` با ترتیب واقعی acquire‌شدنِ قفل یکی
 * نبود (رزولوشن ساعت/جیتر event loop)، پس دو نویسنده‌ی هم‌زمان می‌توانستند
 * با یک `prevHash` مشترک کامیت کنند. حالا `at` هم داخل قفل ساخته می‌شود و
 * پیشینه با `ORDER BY seq DESC` (ستون autoincrement که فقط زیر قفل insert
 * می‌شود) پیدا می‌شود — ترتیب seq دقیقاً ترتیب acquire‌شدن قفل است.
 */
export async function logConsoleAudit(input: ConsoleAuditInput): Promise<void> {
  const row = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('ConsoleAuditLog'))`
    const at = new Date()
    const prev = await tx.consoleAuditLog.findFirst({ orderBy: { seq: 'desc' }, select: { rowHash: true } })
    const prevHash = prev?.rowHash ?? GENESIS

    const argv = input.argv ?? {}
    const base = {
      at: at.toISOString(),
      actorUserId: input.actorUserId,
      actorIp: input.actorIp ?? null,
      userAgent: input.userAgent ?? null,
      station: input.station ?? null,
      sessionShortId: input.sessionShortId ?? null,
      sessionName: input.sessionName ?? null,
      verb: input.verb,
      argv,
      result: input.result,
      prevHash,
    }
    const rowHash = createHash('sha256').update(prevHash + canonicalJson(base)).digest('hex')
    const argvJson = JSON.stringify(argv)

    return tx.consoleAuditLog.create({
      data: {
        at,
        actorUserId: base.actorUserId,
        actorIp: base.actorIp,
        userAgent: base.userAgent,
        station: base.station,
        sessionShortId: base.sessionShortId,
        sessionName: base.sessionName,
        verb: base.verb,
        argv: argvJson,
        payloadSha256: null,
        payloadChars: null,
        result: base.result,
        prevHash,
        rowHash,
      },
    })
  })

  // لایه‌ی ۳ — آینه‌ی journald. لایه‌ی ۱ (REVOKE) و ۲ (trigger) هر دو با
  // دسترسی مالک جدول قابل برداشتن‌اند (schema.prisma کامنت)؛ این خط بیرون از
  // دسترس نقش دیتابیس است و واقعاً برنمی‌گردد.
  console.log(
    `[console-audit] ${JSON.stringify({
      id: row.id,
      at: row.at.toISOString(),
      actorUserId: row.actorUserId,
      verb: row.verb,
      result: row.result,
      station: row.station,
      sessionShortId: row.sessionShortId,
      prevHash: row.prevHash,
      rowHash: row.rowHash,
    })}`
  )
}
