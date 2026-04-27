'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx

import { use } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Calendar, MapPin, User, Hash, CheckCircle, XCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'

export default function ContractOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)

  const { data: contractData, isLoading } = useQuery({
    queryKey: ['payroll-contract', id],
    queryFn: () => fetch(`/api/payroll-contracts/${id}`).then((r) => r.json()),
  })

  const contract = contractData?.data

  if (isLoading) {
    return <div>در حال بارگذاری...</div>
  }

  if (!contract) {
    return <div>پیمان یافت نشد</div>
  }

  return (
    <div className="grid gap-5 lg:gap-7.5">
      {/* اطلاعات پایه */}
      <Card>
        <CardHeader>
          <CardTitle>اطلاعات پایه</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div className="flex items-start gap-3.5">
            <div className="flex items-center justify-center size-9 rounded-lg bg-accent">
              <Hash className="size-5 text-muted-foreground" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-2sm text-muted-foreground">نام پیمان</span>
              <span className="text-sm font-medium">{contract.name}</span>
            </div>
          </div>

          {contract.contractNumber && (
            <div className="flex items-start gap-3.5">
              <div className="flex items-center justify-center size-9 rounded-lg bg-accent">
                <Hash className="size-5 text-muted-foreground" />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-2sm text-muted-foreground">شماره پیمان</span>
                <span className="text-sm font-medium">{contract.contractNumber}</span>
              </div>
            </div>
          )}

          {(contract.province || contract.city) && (
            <div className="flex items-start gap-3.5">
              <div className="flex items-center justify-center size-9 rounded-lg bg-accent">
                <MapPin className="size-5 text-muted-foreground" />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-2sm text-muted-foreground">موقعیت</span>
                <span className="text-sm font-medium">
                  {[contract.province, contract.city].filter(Boolean).join('، ')}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3.5">
            <div className="flex items-center justify-center size-9 rounded-lg bg-accent">
              <Calendar className="size-5 text-muted-foreground" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-2sm text-muted-foreground">تاریخ شروع</span>
              <span className="text-sm font-medium">{toJalali(contract.startDate)}</span>
            </div>
          </div>

          {contract.endDate && (
            <div className="flex items-start gap-3.5">
              <div className="flex items-center justify-center size-9 rounded-lg bg-accent">
                <Calendar className="size-5 text-muted-foreground" />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-2sm text-muted-foreground">تاریخ پایان</span>
                <span className="text-sm font-medium">{toJalali(contract.endDate)}</span>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3.5">
            <div className="flex items-center justify-center size-9 rounded-lg bg-accent">
              {contract.isActive ? (
                <CheckCircle className="size-5 text-success" />
              ) : (
                <XCircle className="size-5 text-destructive" />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-2sm text-muted-foreground">وضعیت</span>
              <span className="text-sm font-medium">
                {contract.isActive ? 'فعال' : 'غیرفعال'}
              </span>
            </div>
          </div>

          {contract.managerUser && (
            <div className="flex items-start gap-3.5">
              <div className="flex items-center justify-center size-9 rounded-lg bg-accent">
                <User className="size-5 text-muted-foreground" />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-2sm text-muted-foreground">مدیر مالی</span>
                <span className="text-sm font-medium">{contract.managerUser.name}</span>
                <span className="text-xs text-muted-foreground">{contract.managerUser.email}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* آمار */}
      <Card>
        <CardHeader>
          <CardTitle>آمار</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-3.5">
            <div className="flex items-center justify-center size-9 rounded-lg bg-accent">
              <User className="size-5 text-muted-foreground" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-2sm text-muted-foreground">تعداد پرسنل</span>
              <span className="text-sm font-medium">{contract._count?.personnel || 0} نفر</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
