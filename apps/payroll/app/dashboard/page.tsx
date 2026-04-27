// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-admin/dashboard/
import Link from 'next/link'
import { Building2, Users, FileText, ListChecks, TrendingUp, UserPlus, ArrowUpRight } from 'lucide-react'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarActions } from '@/components/common/toolbar'
import { PersonnelAvatar } from '@/components/common/personnel-avatar'
import { toJalali } from '@atlas/persian-date'

export const metadata = { title: 'داشبورد' }

const MONTH_FA = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند']

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  const [
    contractCount,
    personnelCount,
    monthlyPayrollCount,
    recentContracts,
    recentMonthlyPayrolls,
    recentPersonnel,
  ] = await Promise.all([
    prisma.payrollContract.count({ where: { isActive: true } }),
    prisma.payrollPersonnel.count({ where: { isActive: true } }),
    prisma.monthlyPayroll.count(),
    prisma.payrollContract.findMany({
      where: { isActive: true },
      include: { _count: { select: { personnel: true } } },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
    prisma.monthlyPayroll.findMany({
      include: {
        contract: { select: { id: true, name: true, city: true } },
        _count: { select: { payrollItems: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
    prisma.payrollPersonnel.findMany({
      include: {
        contract: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ])

  // تعداد پرسنل‌هایی که حداقل یک فیش دارند (تصویری یا اکسلی)
  // تعداد فیش‌های تصویری (PayrollItem با imageUrl)
  const imagePayslipCount = await prisma.payrollItem.count({ where: { imageUrl: { not: null } } })
  
  const personnelWithItemIds = new Set(
    (await prisma.payrollItem.findMany({ select: { personnelId: true } })).map((p) => p.personnelId)
  )
  const personnelWithPayslipCount = personnelWithItemIds.size
  
  // تعداد فیش‌های تصویری متصل به پرسنل
  const imagePayslipAssignedCount = await prisma.payrollItem.count({
    where: { imageUrl: { not: null } }
  })

  const kpis = [
    {
      title: 'پیمان فعال',
      value: contractCount,
      icon: Building2,
      badgeColor: 'primary' as const,
      href: '/dashboard/contracts',
      change: null,
    },
    {
      title: 'پرسنل فعال',
      value: personnelCount,
      icon: Users,
      badgeColor: 'success' as const,
      href: '/dashboard/personnel',
      change: null,
    },
    {
      title: 'فیش حقوقی',
      value: personnelWithPayslipCount,
      icon: FileText,
      badgeColor: 'warning' as const,
      href: '/dashboard/monthly-payroll',
      change: null,
    },
    {
      title: 'لیست حقوق',
      value: monthlyPayrollCount,
      icon: ListChecks,
      badgeColor: 'success' as const,
      href: '/dashboard/monthly-payroll',
      change: null,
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
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5 lg:gap-7.5">

          {/* ردیف اول: KPI Cards — مترونیک inventory-summary style */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lg:gap-5">
            {kpis.map((item) => (
              <Link key={item.title} href={item.href}>
                <Card className="h-full hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-5 flex flex-col gap-3 h-full">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`size-10 rounded-xl flex items-center justify-center text-${item.badgeColor} bg-${item.badgeColor}/10`}>
                        <item.icon className="size-5" />
                      </div>
                      <ArrowUpRight className="size-4 text-muted-foreground/40" />
                    </div>
                    <div className="mt-auto">
                      <p className="text-3xl font-semibold leading-none mb-1.5">{item.value.toLocaleString('fa-IR')}</p>
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs text-muted-foreground">{item.title}</p>
                        {item.change && (
                          <Badge variant="success" appearance="light" size="sm">{item.change}</Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* ردیف دوم: خلاصه فیش‌ها + آخرین لیست‌های حقوق */}
          <div className="grid lg:grid-cols-2 gap-5 lg:gap-7.5">

            {/* آخرین لیست‌های حقوق */}
            <Card>
              <CardHeader>
                <CardTitle>آخرین لیست‌های حقوق</CardTitle>
                <Link href="/dashboard/monthly-payroll" className="text-sm font-medium text-primary hover:underline ms-auto">
                  مشاهده همه
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {recentMonthlyPayrolls.map((m) => (
                    <Link key={m.id} href={`/dashboard/monthly-payroll/${m.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-accent/50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-9 rounded-xl bg-info/10 flex items-center justify-center shrink-0">
                          <ListChecks className="size-4 text-info" />
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-medium truncate">{m.contract.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {MONTH_FA[m.month - 1]} {m.year} · {m._count.payrollItems} نفر
                          </span>
                        </div>
                      </div>
                      <Badge variant={m.status === 'finalized' ? 'success' : 'warning'} appearance="light" size="sm">
                        {m.status === 'finalized' ? 'نهایی' : 'در جریان'}
                      </Badge>
                    </Link>
                  ))}
                  {recentMonthlyPayrolls.length === 0 && (
                    <div className="px-5 py-10 text-center">
                      <ListChecks className="size-8 mx-auto mb-2 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">هیچ لیست حقوقی ثبت نشده</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* آخرین پرسنل ثبت شده */}
            <Card className="h-full">
              <CardHeader>
                <CardTitle>آخرین پرسنل ثبت شده</CardTitle>
                <Link href="/dashboard/personnel" className="text-sm font-medium text-primary hover:underline ms-auto">
                  مشاهده همه
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {recentPersonnel.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <PersonnelAvatar size="sm" />
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-medium truncate">
                            {p.firstName} {p.lastName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {p.contract.name}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">{toJalali(p.createdAt)}</span>
                    </div>
                  ))}
                  {recentPersonnel.length === 0 && (
                    <div className="px-5 py-10 text-center">
                      <UserPlus className="size-8 mx-auto mb-2 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">هیچ پرسنلی ثبت نشده</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

          </div>

          {/* ردیف سوم: پیمان‌های فعال (full width) */}
          <div className="grid lg:grid-cols-2 gap-5 lg:gap-7.5">

            {/* پیمان‌های فعال */}
            <Card>
              <CardHeader>
                <CardTitle>پیمان‌های فعال</CardTitle>
                <Link href="/dashboard/contracts" className="text-sm font-medium text-primary hover:underline ms-auto">
                  مشاهده همه
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {recentContracts.map((c) => (
                    <Link key={c.id} href={`/dashboard/contracts/${c.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-accent/50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                          <Building2 className="size-4 text-primary" />
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-medium truncate">{c.name}</span>
                          <span className="text-xs text-muted-foreground">{c.city} · {c._count.personnel} نفر</span>
                        </div>
                      </div>
                      <Badge variant="success" appearance="light" size="sm">فعال</Badge>
                    </Link>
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

            {/* آمار سریع */}
            <Card>
              <CardHeader>
                <CardTitle>نسبت پیشرفت</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 p-5 pt-2">
                {[
                  {
                    label: 'پرسنل دارای فیش حقوقی',
                    value: personnelCount > 0 ? Math.min(100, Math.round((personnelWithPayslipCount / personnelCount) * 100)) : 0,
                    barColor: 'var(--color-success-accent, var(--color-green-500, #22c55e))',
                    total: personnelCount,
                    done: personnelWithPayslipCount,
                  },
                  {
                    label: 'فیش‌های تصویری متصل',
                    value: imagePayslipCount > 0 ? Math.round((imagePayslipAssignedCount / imagePayslipCount) * 100) : 0,
                    barColor: 'var(--primary)',
                    total: imagePayslipCount,
                    done: imagePayslipAssignedCount,
                  },
                ].map((stat) => (
                  <div key={stat.label} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">{stat.label}</span>
                      <span className="font-semibold">{stat.value}%</span>
                    </div>
                    <div className="h-2 bg-accent rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${stat.value}%`, backgroundColor: stat.barColor }} />
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{stat.done.toLocaleString('fa-IR')} از {stat.total.toLocaleString('fa-IR')}</span>
                      <TrendingUp className="size-3" />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

          </div>

        </div>
      </Container>
    </>
  )
}
