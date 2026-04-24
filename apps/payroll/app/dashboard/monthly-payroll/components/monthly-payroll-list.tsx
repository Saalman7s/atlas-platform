// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { KeenIcon } from '@/components/ui/keen-icon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import Link from 'next/link'

interface MonthlyPayroll {
  id: string
  month: number
  year: number
  workDays: number
  status: string
  createdAt: string
  contract: {
    id: string
    name: string
    city: string
  }
  _count: {
    payrollItems: number
  }
}

const monthNames = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'info' }> = {
  draft: { label: 'پیش‌نویس', variant: 'warning' },
  finalized: { label: 'نهایی شده', variant: 'info' },
  paid: { label: 'پرداخت شده', variant: 'success' },
}

export function MonthlyPayrollList() {
  const { data, isLoading, refetch } = useQuery<{ data: MonthlyPayroll[] }>({
    queryKey: ['monthly-payrolls'],
    queryFn: () => fetch('/api/monthly-payroll').then((r) => r.json()),
  })

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  const payrolls = data?.data || []

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">لیست حقوق ماهانه</h3>
          <span className="text-sm text-muted-foreground">
            {payrolls.length} مورد
          </span>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y">
          {payrolls.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <KeenIcon icon="file-down" className="size-12 mx-auto mb-4 opacity-50" />
              <p>هیچ حقوق ماهانه‌ای ثبت نشده است</p>
            </div>
          ) : (
            payrolls.map((payroll) => (
              <div
                key={payroll.id}
                className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="flex items-center justify-center size-12 rounded-lg bg-primary/10">
                    <KeenIcon icon="calendar" className="size-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold">
                        {monthNames[payroll.month - 1]} {payroll.year}
                      </h4>
                      <Badge
                        variant={statusConfig[payroll.status]?.variant || 'info'}
                        appearance="light"
                        size="sm"
                      >
                        {statusConfig[payroll.status]?.label || payroll.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <KeenIcon icon="briefcase" className="size-4" />
                        {payroll.contract.name}
                      </span>
                      <span className="flex items-center gap-1">
                        <KeenIcon icon="geolocation" className="size-4" />
                        {payroll.contract.city}
                      </span>
                      <span className="flex items-center gap-1">
                        <KeenIcon icon="people" className="size-4" />
                        {payroll._count.payrollItems} نفر
                      </span>
                      <span className="flex items-center gap-1">
                        <KeenIcon icon="time" className="size-4" />
                        {payroll.workDays} روز کاری
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/dashboard/monthly-payroll/${payroll.id}`}>
                      <KeenIcon icon="eye" className="size-4 me-1" />
                      مشاهده
                    </Link>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <KeenIcon icon="dots-vertical" className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/monthly-payroll/${payroll.id}`}>
                          مشاهده جزئیات
                        </Link>
                      </DropdownMenuItem>
                      {payroll.status === 'draft' && (
                        <DropdownMenuItem className="text-destructive">
                          حذف
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
