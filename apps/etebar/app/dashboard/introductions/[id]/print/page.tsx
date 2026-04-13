import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PrintButton, PrintDocument, PrintSection, numberToPersianWords } from '@atlas/print'
import { toJalali } from '@atlas/persian-date'
import { getOrgFilter, requireSession } from '@/lib/api-helpers'
import { db } from '@/lib/db'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function IntroductionPrintPage({ params }: PageProps) {
  const user = await requireSession()
  if (!user) notFound()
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
    <div className="min-h-screen bg-muted/30 p-4 print:bg-white print:p-0">
      <div className="print-hidden mx-auto mb-4 flex max-w-4xl items-center justify-between">
        <Link href={`/dashboard/introductions/${item.id}`} className="rounded-md border border-border bg-background px-4 py-2 text-sm">بازگشت</Link>
        <PrintButton className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">چاپ معرفی‌نامه</PrintButton>
      </div>
      <PrintDocument title="معرفی‌نامه خرید اعتباری" subtitle={`خطاب به مدیر ${item.supplier.name}`}>
        <PrintSection title="متن نامه">
          <div className="space-y-4 text-sm leading-8">
            <p>مدیر محترم {item.supplier.name}</p>
            <p>با سلام؛ بدین‌وسیله {fullName} با کد پرسنلی {item.personnel.personnelCode} و کد ملی {item.personnel.nationalCode} جهت خرید اعتباری به آن مرکز معرفی می‌گردد.</p>
            <p>سقف ماهانه مجاز کسر از حقوق ایشان مبلغ {item.monthlyLimit.toString()} ریال ({monthlyLimitText} ریال) است.</p>
            <p>این معرفی‌نامه تا تاریخ {toJalali(item.expiryDate)} معتبر است و فاکتور خرید باید به نام شخص کارمند صادر شود.</p>
          </div>
        </PrintSection>
        <PrintSection title="مشخصات معرفی‌نامه">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>شماره معرفی‌نامه: {item.introNumber}</div>
            <div>تاریخ صدور: {toJalali(item.issueDate)}</div>
            <div>نام کارمند: {fullName}</div>
            <div>جنسیت: {item.personnel.gender === 'MALE' ? 'آقا' : 'خانم'}</div>
            <div>کد پرسنلی: {item.personnel.personnelCode}</div>
            <div>کد ملی: {item.personnel.nationalCode}</div>
            <div>تأمین‌کننده: {item.supplier.name}</div>
            <div>سازمان: {item.organization.name}</div>
          </div>
        </PrintSection>
      </PrintDocument>
    </div>
  )
}
