import Link from 'next/link'
import { notFound } from 'next/navigation'
import { numberToPersianWords } from '@atlas/print'
import { toJalali } from '@atlas/persian-date'
import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/current-user'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import { getOrgFilter } from '@/lib/api-helpers'
import { db } from '@/lib/db'
import { PrintButton } from './print-button'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function IntroductionPrintPage({ params }: PageProps) {
  const user = await requireRole(FULL_ACCESS_ROLES).catch(() => null)
  if (!user) redirect('/dashboard')
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.introduction.findFirst({
    where: { id, ...(organizationId ? { organizationId } : {}) },
    include: {
      personnel: { select: { firstName: true, lastName: true, gender: true, personnelCode: true, nationalCode: true } },
      supplier: { select: { name: true } },
      organization: { select: { name: true } },
    },
  })
  if (!item) notFound()

  const fullName = `${item.personnel.firstName} ${item.personnel.lastName}`
  const monthlyLimitText = item.monthlyLimitText || numberToPersianWords(item.monthlyLimit.toString())

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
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
      ` }} />
      
      <div className="mx-auto min-h-screen max-w-4xl p-8 print:bg-white print:p-0">
        <div className="print-hidden mx-auto mb-4 flex max-w-4xl items-center justify-between">
          <Link href={`/dashboard/purchase-requests/${item.purchaseRequestId}`} className="rounded-md border border-border bg-background px-4 py-2 text-sm">بازگشت</Link>
          <PrintButton />
        </div>
        
        <div className="mx-auto w-full max-w-4xl rounded-lg border border-border bg-white p-8 shadow-lg print:max-w-none print:rounded-none print:border-0 print:p-8 print:shadow-none">
          {/* Header با لوگو */}
          <header className="mb-8 border-b-2 border-primary/20 pb-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-primary">معرفی‌نامه خرید اعتباری</h1>
                <p className="mt-2 text-base text-muted-foreground">خطاب به مدیر محترم {item.supplier.name}</p>
              </div>
              <div className="text-left">
                <div className="rounded-md bg-primary/10 px-4 py-2">
                  <p className="text-xs text-muted-foreground">شماره معرفی‌نامه</p>
                  <p className="font-mono text-lg font-bold text-primary">{item.introNumber}</p>
                </div>
              </div>
            </div>
          </header>
          
          {/* متن نامه */}
          <section className="mb-8">
            <div className="rounded-lg bg-muted/30 p-6">
              <div className="space-y-5 text-base leading-loose text-foreground">
                <p className="font-semibold">مدیر محترم {item.supplier.name}</p>
                <p className="text-justify">
                  <span className="font-semibold">با سلام و احترام؛</span> بدین‌وسیله <span className="font-semibold text-primary">{fullName}</span> با کد پرسنلی <span className="font-mono font-semibold">{item.personnel.personnelCode}</span> و کد ملی <span className="font-mono font-semibold">{item.personnel.nationalCode}</span> جهت خرید اعتباری به آن مرکز معرفی می‌گردد.
                </p>
                <div className="rounded-md border-r-4 border-primary bg-primary/5 p-4">
                  <p className="text-sm text-muted-foreground">سقف ماهانه مجاز کسر از حقوق</p>
                  <p className="mt-1 font-bold text-primary">
                    {item.monthlyLimit.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')} ریال
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">({monthlyLimitText} ریال)</p>
                </div>
                <p className="text-justify">
                  این معرفی‌نامه تا تاریخ <span className="font-semibold text-destructive">{toJalali(item.expiryDate)}</span> معتبر می‌باشد و فاکتور خرید باید به نام شخص کارمند صادر گردد.
                </p>
              </div>
            </div>
          </section>
          
          {/* مشخصات */}
          <section>
            <h2 className="mb-4 text-lg font-bold text-foreground">مشخصات معرفی‌نامه و کارمند</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">نام کارمند</p>
                <p className="mt-1 font-semibold text-foreground">{fullName}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">جنسیت</p>
                <p className="mt-1 font-semibold text-foreground">
                  {item.personnel.gender === 'MALE' ? 'آقا' : item.personnel.gender === 'FEMALE' ? 'خانم' : '—'}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">کد پرسنلی</p>
                <p className="mt-1 font-mono font-semibold text-foreground">{item.personnel.personnelCode}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">کد ملی</p>
                <p className="mt-1 font-mono font-semibold text-foreground">{item.personnel.nationalCode}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">تأمین‌کننده</p>
                <p className="mt-1 font-semibold text-foreground">{item.supplier.name}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">سازمان</p>
                <p className="mt-1 font-semibold text-foreground">{item.organization.name}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">تاریخ صدور</p>
                <p className="mt-1 font-semibold text-foreground">{toJalali(item.issueDate)}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">تاریخ انقضا</p>
                <p className="mt-1 font-semibold text-destructive">{toJalali(item.expiryDate)}</p>
              </div>
            </div>
          </section>
          
          {/* Footer */}
          <footer className="mt-8 border-t border-border pt-4 text-center text-sm text-muted-foreground">
            <p>این سند به صورت الکترونیکی صادر شده و فاقد امضا می‌باشد.</p>
          </footer>
        </div>
        
      </div>
    </>
  )
}
