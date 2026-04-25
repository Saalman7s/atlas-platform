// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/page.tsx
'use client'

import { use } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Container } from '@/components/common/container'
import {
  Toolbar,
  ToolbarHeading,
  ToolbarTitle,
  ToolbarActions,
} from '@/components/common/toolbar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { KeenIcon } from '@/components/ui/keen-icon'
import Link from 'next/link'
import { MoveLeft } from 'lucide-react'
import PayrollItemHero from './components/payroll-item-hero'
import PayrollItemContent from './components/payroll-item-content'

const monthNames = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

export default function PayrollItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)

  const { data, isLoading } = useQuery({
    queryKey: ['payroll-item', id],
    queryFn: () => fetch(`/api/payroll-items/${id}`).then((r) => r.json()),
  })

  const item = data?.data

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>فیش حقوقی</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard">داشبورد</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard/monthly-payroll">
                    حقوق ماهانه
                  </BreadcrumbLink>
                </BreadcrumbItem>
                {item?.monthlyPayroll && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink
                        href={`/dashboard/monthly-payroll/${item.monthlyPayroll.id}`}
                      >
                        {monthNames[item.monthlyPayroll.month - 1]}{' '}
                        {item.monthlyPayroll.year}
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                  </>
                )}
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>فیش حقوقی</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            {item?.monthlyPayroll && (
              <Button asChild variant="outline">
                <Link
                  href={`/dashboard/monthly-payroll/${item.monthlyPayroll.id}`}
                >
                  <MoveLeft /> بازگشت
                </Link>
              </Button>
            )}
          </ToolbarActions>
        </Toolbar>
      </Container>

      <PayrollItemHero item={item} isLoading={isLoading} />

      <Container>
        <PayrollItemContent item={item} isLoading={isLoading} />
      </Container>
    </>
  )
}
