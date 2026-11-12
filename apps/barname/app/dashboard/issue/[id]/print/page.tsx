// Source: apps/etebar/app/dashboard/introductions/[id]/print/page.tsx:1-50 (`@media print`
// block, `numberToPersianWords` from `@atlas/print`, `toJalali` from `@atlas/persian-date`,
// direct `db` read in a Server Component — no API round-trip). A5, one sheet, margin 8mm,
// labeled «نمونه» — ا۳ (`PACK.md` §۵): the client's real 4-part paper form never arrived.
//
// Does NOT use `@atlas/print`'s `PrintDocument`: that shared component hardcodes
// `@page { size: A4; margin: 12mm }` in its own `<style>` with no prop to override page size —
// adding one is a `packages/core/print` change, outside this card's owned paths. Flagged in the
// card report rather than reaching into a path this card doesn't own.
import { notFound, redirect } from 'next/navigation'
import { numberToPersianWords, PrintButton } from '@atlas/print'
import { toJalali } from '@atlas/persian-date'
import { currentUser } from '@atlas/auth'
import type { Role } from '@prisma/barname-client'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId } from '@/lib/server/tenant'
import { can } from '@/lib/server/rbac'

interface PageProps {
  params: Promise<{ id: string }>
}

const FREIGHT_MODE_LABEL: Record<string, string> = {
  PREPAID: 'پیش‌کرایه (تسویه در مبدأ)',
  COLLECT: 'پس‌کرایه (وصول در مقصد)',
}

export default async function WaybillPrintPage({ params }: PageProps) {
  const sessionUser = await currentUser(authOptions)
  if (!sessionUser) redirect('/login')
  const role = sessionUser.role as unknown as Role // TS2367 — see app/api/waybills/route.ts
  const carrierId = getCarrierId({ carrierId: sessionUser.organizationId })
  const { id } = await params

  const waybill = await db.waybill.findFirst({
    where: { id, carrierId },
    include: {
      originBranch: { select: { name: true, city: { select: { name: true } } } },
      destBranch: { select: { name: true, city: { select: { name: true } } } },
      issuedByUser: { select: { name: true } },
    },
  })
  if (!waybill) notFound()

  // §ت۹: متصدی صدور فقط بارنامه‌ی شهر خودش را می‌بیند؛ کارشناس دفتر مرکزی/مدیر سامانه همه را.
  if (!can(role, 'waybill:view-other-cities')) {
    const me = await db.user.findUnique({ where: { id: sessionUser.id }, select: { branchId: true } })
    if (me?.branchId !== waybill.originBranchId) notFound()
  }

  const amountText = numberToPersianWords(waybill.amount.toString())

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page { size: A5; margin: 8mm; }
          .print-hidden { display: none !important; }
          header, nav, aside, footer { display: none !important; }
          .sidebar, .sidebar-header { display: none !important; }
          .wrapper, main, body { margin: 0 !important; padding: 0 !important; }
          body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      `,
        }}
      />

      <div dir="rtl" className="mx-auto min-h-screen max-w-md p-4 print:p-0">
        <div className="print-hidden mx-auto mb-4 flex max-w-md items-center justify-between">
          <div className="flex items-center gap-2">
            <a
              href="/dashboard/issue"
              className="rounded-md border border-border bg-background px-4 py-2 text-sm"
            >
              بارنامه بعدی
            </a>
            {/* BRB-M7: پس از ثبت، راه مستقیم به فهرست که بارنامه‌ی تازه بالای آن است */}
            <a
              href="/dashboard/waybills"
              className="rounded-md border border-border bg-background px-4 py-2 text-sm"
            >
              فهرست بارنامه‌ها
            </a>
          </div>
          <PrintButton className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90">
            چاپ بارنامه
          </PrintButton>
        </div>

        <div className="mx-auto w-full max-w-md rounded-lg border border-border bg-white p-5 text-black shadow-lg print:max-w-none print:rounded-none print:border-0 print:p-3 print:shadow-none">
          <div className="mb-3 flex items-center justify-between border-b-2 border-black/20 pb-3">
            <div>
              <h1 className="text-lg font-bold">بارنامه حمل بار</h1>
              <p className="mt-1 text-[11px] text-black/60">نمونه — بدون ارزش قانونی</p>
            </div>
            <div className="text-left">
              <p className="text-[10px] text-black/60">شماره بارنامه</p>
              <p className="font-mono text-base font-bold">{waybill.number}</p>
            </div>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded border border-black/15 p-2">
              <p className="text-black/60">مبدأ</p>
              <p className="font-semibold">
                {waybill.originBranch.name} — {waybill.originBranch.city.name}
              </p>
            </div>
            <div className="rounded border border-black/15 p-2">
              <p className="text-black/60">مقصد</p>
              <p className="font-semibold">
                {waybill.destBranch.name} — {waybill.destBranch.city.name}
              </p>
            </div>
            <div className="rounded border border-black/15 p-2">
              <p className="text-black/60">فرستنده</p>
              <p className="font-semibold">{waybill.senderName}</p>
              <p className="font-mono">{waybill.senderPhone}</p>
            </div>
            <div className="rounded border border-black/15 p-2">
              <p className="text-black/60">گیرنده</p>
              <p className="font-semibold">{waybill.receiverName}</p>
              <p className="font-mono">{waybill.receiverPhone}</p>
            </div>
          </div>

          <div className="mb-3 rounded border border-black/15 p-2 text-xs">
            <p className="text-black/60">شرح بار</p>
            <p className="font-semibold">{waybill.cargoDescription}</p>
            <p className="mt-1 text-black/60">تعداد بسته: <span className="font-semibold">{waybill.pieces}</span></p>
          </div>

          <div className="mb-3 rounded border-r-4 border-black/40 bg-black/5 p-2 text-xs">
            <p className="text-black/60">کرایه ({FREIGHT_MODE_LABEL[waybill.freightMode] ?? waybill.freightMode})</p>
            <p className="mt-1 font-bold">
              {waybill.amount.toLocaleString('fa-IR')} ریال
            </p>
            <p className="mt-1 text-black/60">({amountText} ریال)</p>
          </div>

          <div className="flex items-center justify-between text-[11px] text-black/60">
            <span>تاریخ صدور: {toJalali(waybill.issuedAt)}</span>
            <span>صادرکننده: {waybill.issuedByUser.name}</span>
          </div>

          <div className="mt-4 border-t border-black/15 pt-2 text-center text-[10px] text-black/50">
            این سند نمونه است — قالب چاپی نهایی پس از دریافت فرم ۴‌برگی کارفرما جایگزین می‌شود.
          </div>
        </div>
      </div>
    </>
  )
}
