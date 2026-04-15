// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { toJalali, toJalaliDateTime } from '@atlas/persian-date'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Badge } from '@/components/ui/badge'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { KeenIcon } from '@/components/ui/keenicons'
import { getOrgFilter, requireSession } from '@/lib/api-helpers'
import { db } from '@/lib/db'
import { introductionStatusLabels, introductionStatusVariants } from '@/lib/constants/introduction'
import { formatNumber } from '@/lib/utils/format'
import { IntroductionStatusAction } from '../_components/introduction-status-action'

interface PageProps {
  params: Promise<{ id: string }>
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return <div><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-medium">{value}</dd></div>
}

const genderLabels: Record<string, string> = {
  MALE: 'آقا',
  FEMALE: 'خانم',
}

export default async function IntroductionDetailPage({ params }: PageProps) {
  const user = await requireSession()
  if (!user) notFound()
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.introduction.findFirst({
    where: { id, ...(organizationId ? { organizationId } : {}) },
    include: {
      personnel: true,
      supplier: true,
      contract: true,
      purchaseRequest: true,
      installments: { orderBy: { createdAt: 'desc' } },
    },
  })
  if (!item) notFound()

  const monthlyLimit = Number(item.monthlyLimit)
  const usedAmount = Number(item.usedAmount)
  const remainingAmount = Math.max(monthlyLimit - usedAmount, 0)
  const progress = monthlyLimit > 0 ? Math.min(Math.round((usedAmount / monthlyLimit) * 100), 100) : 0
  const lastInstallment = item.installments[0]

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink href="/dashboard">داشبورد</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbLink href="/dashboard/introductions">معرفی‌نامه‌ها</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>{item.introNumber}</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
            <ToolbarTitle>جزئیات معرفی‌نامه</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <IntroductionStatusAction id={item.id} currentStatus={item.status} />
            <Link href={`/dashboard/introductions/${item.id}/edit`}><Button variant="secondary" size="sm"><KeenIcon icon="pencil" className="me-1.5" />ویرایش</Button></Link>
            <Link href="/dashboard/introductions"><Button variant="outline" size="sm"><KeenIcon icon="arrow-right" className="me-1.5" />بازگشت</Button></Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardHeader><CardTitle>اطلاعات اصلی</CardTitle></CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <Row label="شماره معرفی‌نامه" value={<span className="font-mono text-xs">{item.introNumber}</span>} />
                <Row label="وضعیت" value={<Badge variant={introductionStatusVariants[item.status] ?? 'secondary'}>{introductionStatusLabels[item.status] ?? item.status}</Badge>} />
                <Row label="کارمند" value={<Link href={`/dashboard/personnel/${item.personnelId}`} className="hover:text-primary">{item.personnel.firstName} {item.personnel.lastName}</Link>} />
                <Row label="جنسیت" value={genderLabels[item.personnel.gender] ?? item.personnel.gender} />
                <Row label="کد ملی" value={<span className="font-mono text-xs">{item.personnel.nationalCode}</span>} />
                <Row label="تأمین‌کننده" value={<Link href={`/dashboard/suppliers/${item.supplierId}`} className="hover:text-primary">{item.supplier.name}</Link>} />
                <Row label="قرارداد" value={item.contract ? <Link href={`/dashboard/contracts/${item.contractId}`} className="hover:text-primary">{item.contract.contractNumber}</Link> : '—'} />
                <Row label="درخواست خرید اعتباری" value={item.purchaseRequestId ? <Link href={`/dashboard/purchase-requests/${item.purchaseRequestId}`} className="hover:text-primary">{item.purchaseRequestId.slice(0,8)}</Link> : null} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>مبالغ و تاریخ‌ها</CardTitle></CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <Row label="سقف ماهانه" value={`${formatNumber(monthlyLimit)} ریال`} />
                <Row label="سقف به حروف" value={item.monthlyLimitText || '—'} />
                <Row label="مبلغ مصرف‌شده" value={`${formatNumber(usedAmount)} ریال`} />
                <Row label="مانده قابل استفاده" value={`${formatNumber(remainingAmount)} ریال`} />
                <Row label="تاریخ صدور" value={toJalali(item.issueDate)} />
                <Row label="تاریخ انقضا" value={toJalali(item.expiryDate)} />
                <Row label="ثبت در سیستم" value={toJalaliDateTime(item.createdAt)} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>یادداشت</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground">{item.note || 'یادداشتی ثبت نشده است.'}</CardContent>
            </Card>
          </div>
          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle>آمار استفاده</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2"><div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">میزان مصرف</span><span>{progress}%</span></div><Progress value={progress} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <Row label="تعداد خرید" value={item.installments.length} />
                  <Row label="آخرین ثبت" value={lastInstallment ? toJalali(lastInstallment.invoiceDate) : '—'} />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>دسترسی سریع</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Link href={`/dashboard/introductions/${item.id}/print`}><Button variant="primary" className="w-full">چاپ معرفی‌نامه</Button></Link>
                <Link href={`/dashboard/personnel/${item.personnelId}`}><Button variant="outline" className="w-full">مشاهده پرسنل</Button></Link>
                <Link href={`/dashboard/suppliers/${item.supplierId}`}><Button variant="outline" className="w-full">مشاهده تأمین‌کننده</Button></Link>
                item.purchaseRequestId && <Link href={`/dashboard/purchase-requests/${item.purchaseRequestId}`}><Button variant="outline" className="w-full">مشاهده درخواست خرید</Button></Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>
    </>
  )
}
