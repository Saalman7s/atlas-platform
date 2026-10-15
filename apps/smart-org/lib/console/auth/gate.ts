// گیت دسترسی کنسول — DESIGN.md §۱ تصمیم ۵: OWNER فعالِ محیط کاری + PlatformAdmin
// + دستگاه pin‌شده. یک تابع صادرشده (کارت ۲۹)؛ کارت ۲۸ (dashboard/console
// minus _security/_actions) همین تابع را import می‌کند و هیچ گیت دیگری
// نمی‌سازد — این کارت پیش از ۲۸ فرود می‌کند.
import type { NextRequest } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'
import { deviceHashOf, readDeviceSecret } from './device'

export interface ConsoleGateUser {
  id: string
  mobile: string
  name: string
}

export type ConsoleGateDenyReason = 'unauthenticated' | 'not-owner-or-admin' | 'unknown-device'

export type ConsoleGateResult =
  | { ok: true; user: ConsoleGateUser; deviceId: string }
  | { ok: false; reason: ConsoleGateDenyReason }

/**
 * 🔴 دستگاه ناشناخته ⇒ رد، حتی با session معتبر (DESIGN.md §۱ تصمیم ۶، T2).
 * هر فراخوان باید روی ok:false همیشه HTTP ۴۰۴ برگرداند — نه ۴۰۱/۴۰۳ — چون
 * وجود کنسول نباید برای کاربر غیرمجاز از کد وضعیت لو برود (consoleNotFound
 * در index.ts دقیقاً همین را می‌دهد).
 */
export async function getConsoleGate(req: NextRequest): Promise<ConsoleGateResult> {
  const user = await currentUser()
  if (!user?.id) return { ok: false, reason: 'unauthenticated' }

  const isOwner = user.role === 'OWNER'
  if (!isOwner && !user.isPlatformAdmin) return { ok: false, reason: 'not-owner-or-admin' }

  const secret = readDeviceSecret(req)
  if (!secret) return { ok: false, reason: 'unknown-device' }

  const device = await db.consoleDevice.findUnique({ where: { deviceHash: deviceHashOf(secret) } })
  if (!device || device.userId !== user.id || device.revokedAt) {
    return { ok: false, reason: 'unknown-device' }
  }

  // لمس lastSeenAt بی‌خطر است و برای اپراتور («آخرین بار از این دستگاه کِی؟») مفید
  await db.consoleDevice.update({ where: { id: device.id }, data: { lastSeenAt: new Date() } }).catch(() => {})

  return { ok: true, user: { id: user.id, mobile: user.mobile, name: user.name }, deviceId: device.id }
}
