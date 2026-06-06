import { db } from '@/lib/db'

let compatApplied = false

/**
 * هم‌راستا کردن DB با اسکیمای فعلی (انتقال pxdCode از Installment به Personnel).
 * معادل migration: 20260602000001_move_pxd_code_to_personnel
 * idempotent — امن برای فراخوانی مکرر.
 */
export async function ensureInstallmentSchemaCompat(): Promise<void> {
  if (compatApplied) return

  await db.$executeRawUnsafe(`ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "pxdCode" TEXT`)
  await db.$executeRawUnsafe(`ALTER TABLE "Installment" DROP COLUMN IF EXISTS "pxdCode"`)

  compatApplied = true
}
