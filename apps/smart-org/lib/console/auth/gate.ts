// گیت دسترسی کنسول — DESIGN.md §۱ تصمیم ۵: OWNER فعالِ محیط کاری + PlatformAdmin
// + دستگاه pin‌شده. یک تابع صادرشده (کارت ۲۹)؛ کارت ۲۸ (dashboard/console
// minus _security/_actions) همین تابع را import می‌کند و هیچ گیت دیگری
// نمی‌سازد — این کارت پیش از ۲۸ فرود می‌کند.
//
// کارت ۶۲ — گیت باز می‌شود هم تنگ می‌شود (DESIGN-PERUSER.md §۱ «قاعده‌ی
// اعمال»، تصمیم ۲۰/۲۰-ت/۲۰-پ، جواب سؤال ۲ ⇒ گزینه‌ی ۱):
//   باز: عضوی با `User.linuxUser` غیرخالی که نمونه‌ی متناظرش در
//   `listConsoleInstances()` هست هم از این پس عبور می‌کند (نه فقط
//   OWNER/PlatformAdmin).
//   تنگ: نتیجه‌ی عبور یک `scope` می‌گیرد — `{kind:'all'}` برای
//   OWNER/PlatformAdmin، `{kind:'own', instance}` برای بقیه. «این نمونه در
//   دامنه است؟» فقط اینجا تصمیم‌گیری می‌شود (`assertInstanceInScope`)؛ هر
//   ۱۲ route زیر `app/api/console/**` همین را صدا می‌زند، هیچ‌کدام
//   `scope.kind`/`linuxUser` را خودش نمی‌بیند.
// device pin + OTP unlock برای همه، از جمله عضو تازه، سر جایشان می‌مانند —
// این کارت هیچ شرطی از device.ts/otp.ts/csrf.ts/rate-limit.ts را حذف یا
// دور نمی‌زند (آن فایل‌ها حتی در دیف این کارت نیستند).
import type { NextRequest } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'
import { deviceHashOf, readDeviceSecret } from './device'
import { getConsoleInstance, listConsoleInstances } from '../instances'
import type { ConsoleInstance } from '../types'

export interface ConsoleGateUser {
  id: string
  mobile: string
  name: string
  linuxUser: string | null
}

/** `all` = OWNER/PlatformAdmin — همه‌ی نمونه‌ها، هم خواندن هم نوشتن
 * (`assertInstanceInScope` برای این scope همیشه true برمی‌گرداند). مسیر ۱
 * (chat/AI) زیر کارت ۶۳ قاعده‌ی جداگانه‌ای دارد.
 * `own` = عضوِ معمولی، فقط یک نمونه: همان که `linuxUser`ش تعیین می‌کند. */
export type ConsoleScope = { kind: 'all' } | { kind: 'own'; instance: string }

export type ConsoleGateDenyReason = 'unauthenticated' | 'unknown-device' | 'no-linux-user'

export type ConsoleGateResult =
  | { ok: true; user: ConsoleGateUser; scope: ConsoleScope; deviceId?: string }
  | { ok: false; reason: ConsoleGateDenyReason }

export interface ConsoleGateOptions {
  /** 🔴 فقط `nonce`/`unlock`/`unlock/send` این را `false` می‌دهند — همان سه
   * مسیری که خودِ دستگاه را پین می‌کنند یا باید پیش از پین‌شدن اولین
   * دستگاه هم کار کنند (کارت ۲۹'s own reasoning، بی‌تغییر با این کارت).
   * هر route دیگری این را نمی‌دهد؛ پیش‌فرض `true` است. */
  requireDevice?: boolean
}

interface ScopeInput {
  role: string
  isPlatformAdmin: boolean
  linuxUser: string | null
}

/**
 * تصمیمِ دامنه — تابعِ خالص، بی DB/env مستقیم (`listConsoleInstances`/
 * `getConsoleInstance` را فقط از طریقِ توابع صادرشده‌ی خودِ `instances.ts`
 * می‌خواند، نه `process.env`). `OWNER`/`PlatformAdmin` ⇒ `all`، بی‌نیاز به
 * `linuxUser`. بقیه: `linuxUser` باید غیرخالی باشد **و** نمونه‌ی متناظرش
 * در env پیکربندی‌شده باشد — وگرنه `null` («رد»؛ `getConsoleGate` این را
 * به دلیلِ `'no-linux-user'` نگاشت می‌کند، چون این تابع خودش فقط یک
 * scope یا `null` می‌دهد، نه یک «دلیل»).
 */
export function scopeFor(user: ScopeInput): ConsoleScope | null {
  if (user.role === 'OWNER' || user.isPlatformAdmin) return { kind: 'all' }
  if (!user.linuxUser) return null
  const instance = getConsoleInstance(user.linuxUser)
  if (!instance) return null
  return { kind: 'own', instance: user.linuxUser }
}

/**
 * آیا `instanceKey` در دامنه‌ی `gate` است؟ `all` ⇒ همیشه بله. `own` ⇒ فقط
 * همان یک نمونه — کدام ایستگاهِ آن نمونه اهمیت ندارد («ایستگاه ≠ نمونه»،
 * کارت ۶۲: نمونه‌ی tech01 دو ایستگاه دارد، `tech01` و `tech01-redman`، و
 * هر دو همین یک فراخوانی را رد می‌کنند). 🔴 **یک تابع، یک جا**: هر ۱۲
 * route زیر `app/api/console/**` همین را صدا می‌زند؛ هیچ‌کدام
 * `gate.scope.kind`/`instance` را خودش مقایسه نمی‌کند.
 */
export function assertInstanceInScope(gate: { scope: ConsoleScope }, instanceKey: string): boolean {
  return gate.scope.kind === 'all' || gate.scope.instance === instanceKey
}

/** نمونه‌های درون دامنه، به‌صورت آبجکتِ کامل (`ConsoleInstance`، نه فقط
 * کلید) — برای فن‌اوتِ خواندن‌هایی مثل فهرست سشن‌ها (`getSessionsFor`،
 * کارت ۶۱). `own` با نمونه‌ای که از env ناپدید شده (بین لحظه‌ی گیت و این
 * فراخوانی) ⇒ آرایه‌ی خالی، نه throw — همان posture دفاعی `scopeFor`. */
export function instancesInScope(scope: ConsoleScope): ConsoleInstance[] {
  if (scope.kind === 'all') return listConsoleInstances()
  const instance = getConsoleInstance(scope.instance)
  return instance ? [instance] : []
}

/** نمونه‌ی پیش‌فرض/پس‌روی‌سازگار — همان ردیفِ اولِ `listConsoleInstances()`
 * (بی‌پیکربندیِ چندنمونه‌ای = همان ردیف تکیِ `'saeed'`ی پیش از کارت ۶۱).
 * فقط برای فعل‌های تک‌هدفی که هنوز (پیش از UI کارت ۶۶) فیلد `instance` را
 * از کلاینت نمی‌گیرند — رفتار امروزِ OWNER را بیت‌به‌بیت نگه می‌دارد. */
export function defaultInstanceKey(): string {
  return listConsoleInstances()[0]?.key ?? 'saeed'
}

/**
 * 🔴 دستگاه ناشناخته ⇒ رد، حتی با session معتبر (DESIGN.md §۱ تصمیم ۶، T2).
 * هر فراخوان باید روی ok:false همیشه HTTP ۴۰۴ برگرداند — نه ۴۰۱/۴۰۳ — چون
 * وجود کنسول نباید برای کاربر غیرمجاز از کد وضعیت لو برود (consoleNotFound
 * در index.ts دقیقاً همین را می‌دهد).
 */
export async function getConsoleGate(req: NextRequest, opts: ConsoleGateOptions = {}): Promise<ConsoleGateResult> {
  const requireDevice = opts.requireDevice !== false

  const sessionUser = await currentUser()
  if (!sessionUser?.id) return { ok: false, reason: 'unauthenticated' }

  // 🔴 کارت ۶۲: `linuxUser` همین‌جا از DB، هر بار — نه از session/JWT
  // (کارت ۶۰: کهنه‌شدنِ یک هویت امنیتی تا logout باگ است).
  const dbUser = await db.user.findUnique({ where: { id: sessionUser.id }, select: { linuxUser: true } })

  const scope = scopeFor({
    // نقشِ گم ⇒ پیش‌فرض ایمن‌تر، MEMBER — هرگز OWNER ضمنی (همان posture
    // کارت ۶۳'s check، بخش «د»).
    role: sessionUser.role ?? 'MEMBER',
    isPlatformAdmin: Boolean(sessionUser.isPlatformAdmin),
    linuxUser: dbUser?.linuxUser ?? null,
  })
  if (!scope) return { ok: false, reason: 'no-linux-user' }

  const gateUser: ConsoleGateUser = { id: sessionUser.id, mobile: sessionUser.mobile, name: sessionUser.name, linuxUser: dbUser?.linuxUser ?? null }

  if (!requireDevice) {
    return { ok: true, user: gateUser, scope }
  }

  const secret = readDeviceSecret(req)
  if (!secret) return { ok: false, reason: 'unknown-device' }

  const device = await db.consoleDevice.findUnique({ where: { deviceHash: deviceHashOf(secret) } })
  if (!device || device.userId !== sessionUser.id || device.revokedAt) {
    return { ok: false, reason: 'unknown-device' }
  }

  // لمس lastSeenAt بی‌خطر است و برای اپراتور («آخرین بار از این دستگاه کِی؟») مفید
  await db.consoleDevice.update({ where: { id: device.id }, data: { lastSeenAt: new Date() } }).catch(() => {})

  return { ok: true, user: gateUser, scope, deviceId: device.id }
}
