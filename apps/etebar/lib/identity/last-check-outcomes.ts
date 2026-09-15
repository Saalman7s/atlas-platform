/**
 * آخرین نتیجهٔ هر نوع چک احراز هویت (ثبت احوال/شاهکار) یک یا چند پرسنل — برای پاس‌دادن
 * `lastIdentityOutcome`/`lastMobileOutcome` به `getIdentityProblems` (SHAREHOLDER_REGISTER.md §۵.۲).
 * همان کوئری‌ای که `app/api/shares/export/cooperative-chamber/route.ts` برای گروهی از پرسنل می‌زند،
 * اینجا برای استفادهٔ عمومی (یک نفر یا گروه) جدا شده.
 */
import { db } from '@/lib/db'
import type { LastCheckOutcome } from './identity-problems'

export interface LastCheckOutcomes {
  lastIdentityOutcome: LastCheckOutcome
  lastMobileOutcome: LastCheckOutcome
}

export async function getLastCheckOutcomesMap(personnelIds: string[]): Promise<Map<string, LastCheckOutcomes>> {
  if (personnelIds.length === 0) return new Map()
  const rows = await db.identityCheck.findMany({
    where: { personnelId: { in: personnelIds } },
    orderBy: { createdAt: 'desc' },
    select: { personnelId: true, type: true, outcome: true },
    distinct: ['personnelId', 'type'],
  })
  const map = new Map<string, LastCheckOutcomes>()
  for (const id of personnelIds) map.set(id, { lastIdentityOutcome: undefined, lastMobileOutcome: undefined })
  for (const row of rows) {
    if (!row.personnelId) continue
    const entry = map.get(row.personnelId)
    if (!entry) continue
    if (row.type === 'NATIONAL_IDENTITY') entry.lastIdentityOutcome = row.outcome as LastCheckOutcome
    if (row.type === 'MOBILE_OWNERSHIP') entry.lastMobileOutcome = row.outcome as LastCheckOutcome
  }
  return map
}

export async function getLastCheckOutcomes(personnelId: string): Promise<LastCheckOutcomes> {
  const map = await getLastCheckOutcomesMap([personnelId])
  return map.get(personnelId) ?? { lastIdentityOutcome: undefined, lastMobileOutcome: undefined }
}
