// Source: apps/aatilis-panel/app/(public)/landing/page.tsx (public server-component shape) +
// `Card`/`Badge` from `@atlas/ui` (rule 0).
//
// 🔴 SECURITY CRITICAL: this is a PUBLIC page — no login required.
//    The DB query below uses an EXPLICIT `select` allow-list. Personal and financial fields
//    (فرستنده، گیرنده، کرایه، شرح بار، کد ملی، امضا، عکس بار) are NEVER fetched here.
//    Any addition to `select` must be reviewed before merging.
//
// Carrier resolution: same single-carrier fallback as `app/api/track/[number]/route.ts`.
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import type { Prisma, WaybillStatus } from '@prisma/barname-client'
import { Badge, Card } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { db } from '@/lib/db'
import { scoped } from '@/lib/server/tenant'

interface PageProps {
  params: Promise<{ number: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { number } = await params
  return { title: `پیگیری بارنامه ${number}` }
}

// Status-timeline order (§ت بارنامه).
const TIMELINE: { status: WaybillStatus; label: string }[] = [
  { status: 'REGISTERED', label: 'صدور' },
  { status: 'IN_TRANSIT', label: 'در راه' },
  { status: 'AWAITING_DISTRIBUTION', label: 'آماده‌ی توزیع' },
  { status: 'DELIVERED', label: 'تحویل' },
]

// SHORTAGE/LOST fall outside the linear timeline; show them as an alert, not a step.
const ALERT_STATUSES: Partial<Record<WaybillStatus, string>> = {
  SHORTAGE: 'کسری بار گزارش‌شده',
  LOST: 'مفقود',
  CLOSED: 'بسته‌شده',
}

function timelineIndex(status: WaybillStatus): number {
  return TIMELINE.findIndex((step) => step.status === status)
}

export default async function TrackPage({ params }: PageProps) {
  const { number } = await params

  // Single-carrier fallback (§ت۱).
  const carrier = await db.carrier.findFirst({
    where: { isActive: true },
    select: { id: true },
  })
  if (!carrier) notFound()

  const where = scoped<Prisma.WaybillWhereInput>(carrier.id, { number })

  const waybill = await db.waybill.findFirst({
    where,
    // ✅ EXPLICIT ALLOW-LIST — same as the API route. No personal data.
    select: {
      number: true,
      status: true,
      issuedAt: true,
      pieces: true,
      originBranch: { select: { city: { select: { name: true } } } },
      destBranch: { select: { city: { select: { name: true } } } },
      delivery: { select: { deliveredAt: true } },
    },
  })

  if (!waybill) notFound()

  const currentIdx = timelineIndex(waybill.status)
  const alertLabel = ALERT_STATUSES[waybill.status]

  return (
    <div className="max-w-2xl mx-auto space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold">پیگیری بارنامه</h1>
        <p className="mt-1 text-muted-foreground">شماره: {waybill.number}</p>
      </div>

      {/* Summary card — only allowed public fields */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">مسیر</span>
          <span className="font-medium">
            {waybill.originBranch.city.name} ← {waybill.destBranch.city.name}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">تعداد بسته</span>
          <span className="font-medium">{waybill.pieces.toLocaleString('fa-IR')}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">تاریخ صدور</span>
          <span className="font-medium">{toJalali(waybill.issuedAt)}</span>
        </div>
        {waybill.delivery?.deliveredAt && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">تاریخ تحویل</span>
            <span className="font-medium">{toJalali(waybill.delivery.deliveredAt)}</span>
          </div>
        )}
      </Card>

      {/* Alert for non-linear statuses */}
      {alertLabel && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          وضعیت بارنامه: <strong>{alertLabel}</strong> — برای اطلاعات بیشتر با باربری تماس بگیرید.
        </div>
      )}

      {/* Linear status timeline */}
      {!alertLabel && (
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-muted-foreground">وضعیت ارسال</h2>
          <ol className="relative border-r border-border me-3 space-y-6">
            {TIMELINE.map((step, idx) => {
              const isDone = currentIdx >= idx
              const isCurrent = currentIdx === idx
              return (
                <li key={step.status} className="me-6">
                  <span
                    className={[
                      'absolute -end-3.5 flex h-7 w-7 items-center justify-center rounded-full border-2',
                      isDone
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-muted bg-background text-muted-foreground',
                    ].join(' ')}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={[
                        'text-sm font-medium',
                        isDone ? 'text-foreground' : 'text-muted-foreground',
                      ].join(' ')}
                    >
                      {step.label}
                    </span>
                    {isCurrent && (
                      <Badge variant="primary" className="text-xs">وضعیت فعلی</Badge>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </Card>
      )}
    </div>
  )
}
