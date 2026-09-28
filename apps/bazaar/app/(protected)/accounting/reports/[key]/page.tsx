// فاز ۲۴ گام ۳ / کارت ۲۸ — صفحهٔ عمومی گزارش (ت۴۶، ت۵۳).
// Source: apps/bazaar/app/(protected)/accounting/trial-balance/page.tsx خطوط ۱۰–۱۳
//   (getServerSession + نگهبان نقش) — آن فایل متعلق به کارت ۳۰ است؛ فقط همین ۴ خط کپی شد.
//
// این صفحه دو کار اضافه می‌کند:
//   ۱. ReportDefinition را برای بررسی وجود و خواندن status می‌خواند (جهت نشان آب ت۵۳).
//   ۲. اگر تعریف یافت نشد، یک پیام فارسی نمایش می‌دهد — نه crash.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { PageShell } from '@atlas/ui'
import { ReportView } from '@/components/reports/report-view'
import type { ReportDefinitionStatus } from '@/lib/accounting/report-status'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  return { title: `گزارش ${key} | بازار` }
}

export default async function ReportPage({ params }: { params: Promise<{ key: string }> }) {
  // ── نگهبان نقش (کپی از trial-balance/page.tsx خطوط ۱۰–۱۳) ──────────────────
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')
  // ────────────────────────────────────────────────────────────────────────────

  const { key } = await params

  // ── organizationId از سشن ──────────────────────────────────────────────────
  const organizationId = (session.user as { organizationId?: string | null } | undefined)
    ?.organizationId ?? null

  // ── بررسی وجود تعریف + خواندن status برای نشان آب (ت۵۳) ───────────────────
  // SUPER_ADMIN ممکن است organizationId متفاوتی داشته باشد؛ ساده‌ترین راه
  // بررسی با همین organizationId است — اگر نبود، ensureSystemReportDefinitions هنوز
  // اجرا نشده و GET /api/accounting/reports خودش idempotent upsert می‌کند.
  let definitionStatus: ReportDefinitionStatus | undefined
  let definitionTitle = 'گزارش'
  let definitionExists = false

  if (organizationId) {
    const row = await db.reportDefinition.findUnique({
      where: { organizationId_key: { organizationId, key } },
      select: { status: true, title: true },
    })
    if (row) {
      definitionExists = true
      definitionStatus = row.status as ReportDefinitionStatus
      definitionTitle = row.title
    }
  }

  // اگر تعریف برای این سازمان یافت نشد، یک پیام فارسی نشان بده
  if (!definitionExists) {
    return (
      <PageShell title="گزارش یافت نشد" description={`کلید گزارش: ${key}`}>
        <div
          className="flex flex-col items-center justify-center py-16 text-center gap-2"
          dir="rtl"
        >
          <p className="text-base font-medium text-foreground">گزارشی با این کلید وجود ندارد</p>
          <p className="text-sm text-muted-foreground">
            کلید «{key}» در این سازمان تعریف نشده است.
          </p>
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell title={definitionTitle}>
      <ReportView definitionKey={key} definitionStatus={definitionStatus} />
    </PageShell>
  )
}
