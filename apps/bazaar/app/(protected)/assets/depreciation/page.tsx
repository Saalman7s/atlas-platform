// Source: apps/bazaar/app/(protected)/periods/page.tsx (گارد سمت سرور + Container shell)
// فاز ۲۱ کارت ۱۲ — صفحهٔ اجرای استهلاک ماهانه.
// ق۱۳ (فاز ۱۷): فقط ADMIN/SUPER_ADMIN — گیت سمت سرور، نه فقط منو.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { toJalali } from '@atlas/persian-date'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import type { RecentRunRow } from './components/depreciation-run-page'
import { DepreciationRunPage } from './components/depreciation-run-page'

export const metadata = { title: 'اجرای استهلاک ماهانه | بازار' }

export default async function DepreciationRunnerPage() {
  const session = await getServerSession(authOptions)
  const user = session?.user as { role?: string; organizationId?: string } | undefined
  if (!session || (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN')) redirect('/pos')

  const organizationId = user?.organizationId ?? null

  // اجراهای اخیر — آخرین ۳۰ ماه، برای نمایش لیست و تشخیص «قبلاً اجرا شده»
  const runs = organizationId
    ? await db.depreciationRun.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: {
          id: true,
          jalaliYear: true,
          jalaliMonth: true,
          totalAmount: true,
          createdAt: true,
          createdBy: { select: { name: true } },
        },
      })
    : []

  const recentRuns: RecentRunRow[] = runs.map((r) => ({
    id: r.id,
    jalaliYear: r.jalaliYear,
    jalaliMonth: r.jalaliMonth,
    totalAmount: r.totalAmount,
    // تاریخ را سمت سرور به جلالی تبدیل می‌کنیم — کلاینت رشتهٔ آمادهٔ نمایش می‌گیرد
    createdAt: toJalali(r.createdAt),
    createdByName: r.createdBy?.name ?? null,
  }))

  return <DepreciationRunPage recentRuns={recentRuns} />
}
