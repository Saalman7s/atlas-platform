// Source: apps/etebar/app/dashboard/introductions/[id]/print/page.tsx
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { toJalaliDateTime } from '@atlas/persian-date'
import { requireModule } from '@/bonyad/lib/hosting/current-user'
import { Module } from '@/bonyad/lib/hosting/db'
import { getDepositWithItems } from '@/bonyad/lib/hosting/services/deposit-service'
import { depositStatusLabels } from '@/bonyad/lib/hosting/constants/deposit'
import { PrintButton } from './print-button'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function DepositPrintPage({ params }: PageProps) {
  const user = await requireModule(Module.DEPOSIT)
  if (!user.tenantId) throw new Error('FORBIDDEN: کاربر بدون مستأجر معتبر')
  const { id } = await params

  const deposit = await getDepositWithItems(user.tenantId, id)
  if (!deposit) notFound()

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page { size: A4; margin: 12mm; }
          .print-hidden { display: none !important; }
          header, nav, aside, footer { display: none !important; }
          .sidebar { display: none !important; }
          .sidebar-header { display: none !important; }
          .wrapper { margin: 0 !important; padding: 0 !important; }
          body { margin: 0 !important; padding: 0 !important; }
          main { margin: 0 !important; padding: 0 !important; }
          body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      `,
        }}
      />

      <div className="mx-auto min-h-screen max-w-3xl p-8 print:bg-white print:p-0">
        <div className="print-hidden mx-auto mb-4 flex max-w-3xl items-center justify-between">
          <Link href="/dashboard/hosting/deposits" className="rounded-md border border-border bg-background px-4 py-2 text-sm">بازگشت</Link>
          <PrintButton />
        </div>

        <div className="mx-auto w-full max-w-3xl rounded-lg border border-border bg-white p-8 shadow-lg print:max-w-none print:rounded-none print:border-0 print:p-8 print:shadow-none">
          <header className="mb-8 flex items-center justify-between border-b-2 border-primary/20 pb-6">
            <div>
              <h1 className="text-2xl font-bold text-primary">قبض امانت</h1>
              <p className="mt-2 text-sm text-muted-foreground">دوره: {deposit.event.name}</p>
            </div>
            <div className="text-left">
              <div className="rounded-md bg-primary/10 px-4 py-2">
                <p className="text-xs text-muted-foreground">شماره قبض</p>
                <p className="font-mono text-lg font-bold text-primary">{deposit.receiptNumber}</p>
              </div>
            </div>
          </header>

          <section className="mb-8">
            <h2 className="mb-4 text-lg font-bold text-foreground">مشخصات سپارنده</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">نام سپارنده</p>
                <p className="mt-1 font-semibold text-foreground">{deposit.depositorName}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">وضعیت</p>
                <p className="mt-1 font-semibold text-foreground">{depositStatusLabels[deposit.status] ?? deposit.status}</p>
              </div>
              {deposit.cardNumber && (
                <div className="rounded-lg border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">شماره کارت تردد</p>
                  <p className="mt-1 font-mono font-semibold text-foreground">{deposit.cardNumber}</p>
                </div>
              )}
              {deposit.depositorNc && (
                <div className="rounded-lg border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">کد ملی</p>
                  <p className="mt-1 font-mono font-semibold text-foreground">{deposit.depositorNc}</p>
                </div>
              )}
              {deposit.phone && (
                <div className="rounded-lg border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">موبایل</p>
                  <p className="mt-1 font-mono font-semibold text-foreground">{deposit.phone}</p>
                </div>
              )}
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">تاریخ سپردن</p>
                <p className="mt-1 font-semibold text-foreground">{toJalaliDateTime(deposit.storedAt)}</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-lg font-bold text-foreground">اقلام امانت</h2>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="p-2 text-start">عنوان</th>
                  <th className="p-2 text-start">تعداد</th>
                  <th className="p-2 text-start">توضیح</th>
                </tr>
              </thead>
              <tbody>
                {deposit.items.map((item) => (
                  <tr key={item.id} className="border-b border-border">
                    <td className="p-2 font-semibold text-foreground">{item.title}</td>
                    <td className="p-2 font-mono text-foreground">{item.quantity}</td>
                    <td className="p-2 text-muted-foreground">{item.note ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {deposit.note && (
            <section className="mt-6 rounded-md border-r-4 border-primary bg-primary/5 p-4">
              <p className="text-sm text-muted-foreground">توضیحات</p>
              <p className="mt-1 text-foreground">{deposit.note}</p>
            </section>
          )}

          <footer className="mt-8 border-t border-border pt-4 text-center text-sm text-muted-foreground">
            <p>این قبض را تا زمان بازپس‌گیری امانت نزد خود نگه دارید.</p>
          </footer>
        </div>
      </div>
    </>
  )
}
