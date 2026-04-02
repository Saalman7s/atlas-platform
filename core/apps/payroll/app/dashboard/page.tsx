import Link from 'next/link'
import { Building2, Users, FileText, Upload, ArrowUpRight, Files, CheckCircle2, AlertCircle } from 'lucide-react'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@atlas/database'
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from '@atlas/ui'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarActions } from '@/components/common/toolbar'

export const metadata = { title: 'داشبورد' }

const MONTH_FA = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند']

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  const [contractCount, personnelCount, payslipCount, successCount, recentPayslips, recentContracts] = await Promise.all([
    prisma.payrollContract.count({ where: { isActive: true } }),
    prisma.payrollPersonnel.count({ where: { isActive: true } }),
    prisma.payslip.count(),
    prisma.payslip.count({ where: { status: 'success' } }),
    prisma.payslip.findMany({
      include: {
        personnel: { select: { firstName: true, lastName: true, nationalCode: true } },
        uploadedBy: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.payrollContract.findMany({
      where: { isActive: true },
      include: { _count: { select: { personnel: true } } },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
  ])

  const kpis = [
    {
      title: 'پیمان فعال',
      value: contractCount,
      icon: Building2,
      color: 'text-primary bg-primary/10',
      href: '/dashboard/contracts',
    },
    {
      title: 'پرسنل فعال',
      value: personnelCount,
      icon: Users,
      color: 'text-success bg-success/10',
      href: '/dashboard/personnel',
    },
    {
      title: 'کل فیش‌ها',
      value: payslipCount,
      icon: FileText,
      color: 'text-warning bg-warning/10',
      href: '/dashboard/slips',
    },
    {
      title: 'فیش موفق',
      value: successCount,
      icon: CheckCircle2,
      color: 'text-info bg-info/10',
      href: '/dashboard/slips',
    },
  ]

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <h1 className="text-xl font-medium leading-none text-foreground">داشبورد</h1>
            <p className="text-sm text-muted-foreground">خوش آمدید، {session?.user?.name}</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/slips/bulk-upload">
                <Files className="size-4" />
                آپلود دسته‌ای
              </Link>
            </Button>
            <Button asChild variant="primary" size="sm">
              <Link href="/dashboard/slips/upload">
                <Upload className="size-4" />
                آپلود فیش
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5 lg:gap-7.5">

          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lg:gap-5">
            {kpis.map((item) => (
              <Link key={item.title} href={item.href}>
                <Card className="h-full hover:border-primary/40 transition-colors cursor-pointer">
                  <CardContent className="p-5 flex flex-col gap-3.5 h-full">
                    <div className="flex items-center justify-between">
                      <div className={`size-10 rounded-xl flex items-center justify-center ${item.color}`}>
                        <item.icon className="size-5" />
                      </div>
                      <ArrowUpRight className="size-4 text-muted-foreground/40" />
                    </div>
                    <div className="mt-auto">
                      <p className="text-2xl font-bold leading-none mb-1.5">{item.value}</p>
                      <p className="text-xs text-muted-foreground">{item.title}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* دو ستون: آخرین فیش‌ها + آخرین پیمان‌ها */}
          <div className="grid lg:grid-cols-2 gap-5 lg:gap-7.5">

            {/* آخرین فیش‌های آپلود شده */}
            <Card>
              <CardHeader>
                <CardTitle>آخرین فیش‌های آپلود شده</CardTitle>
                <Link href="/dashboard/slips" className="text-sm text-primary hover:underline ms-auto">
                  مشاهده همه
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {recentPayslips.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs shrink-0">
                          {p.personnel?.firstName?.charAt(0)}{p.personnel?.lastName?.charAt(0)}
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-medium truncate">
                            {p.personnel?.firstName} {p.personnel?.lastName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {p.month <= 12 ? MONTH_FA[p.month - 1] : p.month} {p.year}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          variant={p.status === 'success' ? 'success' : p.status === 'unassigned' ? 'warning' : 'destructive'}
                          appearance="light" size="sm"
                        >
                          {p.status === 'success' ? 'موفق' : p.status === 'unassigned' ? 'بدون پرسنل' : 'ناموفق'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {recentPayslips.length === 0 && (
                    <div className="px-5 py-10 text-center">
                      <AlertCircle className="size-8 mx-auto mb-2 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">هیچ فیشی آپلود نشده است</p>
                      <Button asChild variant="primary" size="sm" className="mt-3">
                        <Link href="/dashboard/slips/upload">آپلود اولین فیش</Link>
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* پیمان‌های فعال */}
            <Card>
              <CardHeader>
                <CardTitle>پیمان‌های فعال</CardTitle>
                <Link href="/dashboard/contracts" className="text-sm text-primary hover:underline ms-auto">
                  مشاهده همه
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {recentContracts.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Building2 className="size-3.5 text-primary" />
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-medium truncate">{c.name}</span>
                          <span className="text-xs text-muted-foreground">{c.city}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="secondary" appearance="light" size="sm">
                          {c._count.personnel} نفر
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {recentContracts.length === 0 && (
                    <div className="px-5 py-10 text-center">
                      <p className="text-sm text-muted-foreground">هیچ پیمانی ثبت نشده است</p>
                      <Button asChild variant="primary" size="sm" className="mt-3">
                        <Link href="/dashboard/contracts/new">ثبت پیمان</Link>
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

          </div>

        </div>
      </Container>
    </>
  )
}
