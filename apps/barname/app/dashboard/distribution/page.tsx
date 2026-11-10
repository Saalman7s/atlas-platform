// Source: apps/etebar/app/dashboard/suppliers/page.tsx:11-48 (Container/Toolbar/Suspense shell).
//
// Server component, like card 8's `app/dashboard/waybills/page.tsx` — this card owns no GET
// path of its own (`app/api/deliveries/**`/`app/api/discrepancies/**` are POST-only), so the
// list is read straight off `db` here instead of through a client fetch hook.
import { Suspense } from 'react'
import { Container, Skeleton, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle, Badge } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { db } from '@/lib/db'
import { requireDistributionViewer } from './_lib/distribution-access'
import { DistributionList } from './_components/distribution-list'
import { InboundTransitList } from './_components/inbound-transit-list'

export default async function DistributionPage() {
  const viewer = await requireDistributionViewer()

  // 🔴 پیوست۱ بند۲: این صفحه فقط‌خواندنی است — کوئری زیر تنها «امروز»ِ شعبه‌ی خودِ کاربر را
  // می‌آورد (ت۹)، و هیچ مسیر نوشتنی برای خودِ بارنامه در این صفحه نیست؛ دو کنش «ثبت تحویل» و
  // «ثبت کسری/مفقودی» هر کدام یک رکورد جدا می‌سازند (`Delivery`/`Discrepancy`), هرگز ویرایش
  // بارنامه. مرز روز «امروز» از خودِ وضعیت `AWAITING_DISTRIBUTION` می‌آید، نه یک فیلتر تاریخ —
  // این مدل هیچ ستون «تاریخ رسیدن به توزیع» ندارد؛ آنچه جلالی‌شده همان تاریخ عنوان صفحه است
  // (`toJalali`، منطقه‌ی زمانی Asia/Tehran — هرگز `new Date().toISOString().slice(0,10)`).
  const waybills = await db.waybill.findMany({
    where: {
      carrierId: viewer.carrierId,
      destBranchId: viewer.branchId,
      status: 'AWAITING_DISTRIBUTION',
    },
    orderBy: { issuedAt: 'asc' },
    select: {
      id: true,
      number: true,
      senderName: true,
      senderPhone: true,
      receiverName: true,
      receiverPhone: true,
      cargoDescription: true,
      pieces: true,
      amount: true,
      freightMode: true,
      originBranch: { select: { name: true, city: { select: { name: true } } } },
    },
  })

  // Card 22, flow gap step 2: own-branch inbound IN_TRANSIT waybills waiting for the «رسید به
  // شعبه» action that moves them to AWAITING_DISTRIBUTION — the status the list above actually
  // reads. Same read-only boundary as the query above (§ت۹): this never edits the waybill
  // itself, the PATCH route is a separate, narrowly-guarded transition.
  const inboundTransit = await db.waybill.findMany({
    where: {
      carrierId: viewer.carrierId,
      destBranchId: viewer.branchId,
      status: 'IN_TRANSIT',
    },
    orderBy: { issuedAt: 'asc' },
    select: {
      id: true,
      number: true,
      senderName: true,
      cargoDescription: true,
      pieces: true,
      originBranch: { select: { name: true, city: { select: { name: true } } } },
    },
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>توزیع امروز</ToolbarTitle>
            <p className="text-sm text-muted-foreground">{toJalali(new Date())}</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Badge variant="primary" appearance="light" size="lg">
              {waybills.length.toLocaleString('fa-IR')} بارنامه در انتظار تحویل
            </Badge>
          </ToolbarActions>
        </Toolbar>
      </Container>
      {inboundTransit.length > 0 ? (
        <Container>
          <h3 className="text-base font-semibold text-mono mb-3">در راه این شعبه</h3>
          <InboundTransitList waybills={inboundTransit} />
        </Container>
      ) : null}
      <Container>
        <Suspense
          fallback={
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full rounded-xl" />
              ))}
            </div>
          }
        >
          <DistributionList waybills={waybills} />
        </Suspense>
      </Container>
    </>
  )
}
