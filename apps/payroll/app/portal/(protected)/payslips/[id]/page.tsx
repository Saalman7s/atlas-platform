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
import { MoveLeft } from 'lucide-react'
import Link from 'next/link'
import PayrollItemHero from './components/payroll-item-hero'
import PayrollItemContent from './components/payroll-item-content'

const monthNames = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

export default function PortalPayslipDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)

  const { data, isLoading } = useQuery({
    queryKey: ['portal-payslip', id],
    queryFn: () => fetch(`/api/portal/payroll-items/${id}`).then((r) => r.json()),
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
                  <BreadcrumbLink href="/portal/payslips">فیش‌های حقوقی</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>جزئیات</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <Link href="/portal/payslips">
                <MoveLeft /> بازگشت
              </Link>
            </Button>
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
