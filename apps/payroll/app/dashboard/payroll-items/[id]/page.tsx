// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/page.tsx
'use client'

import { use } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Container } from '@/components/common/container'
import { Navbar, NavbarActions } from '@/partials/navbar/navbar'
import {
  Button,
} from '@atlas/ui'
import Link from 'next/link'
import { MoveLeft, Printer } from 'lucide-react'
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
      <PayrollItemHero item={item} isLoading={isLoading} />
      <Container>
        <Navbar>
          <div />
          <NavbarActions>
            <Button asChild variant="outline">
              <Link href={item?.monthlyPayroll ? `/dashboard/monthly-payroll/${item.monthlyPayroll.id}` : '/dashboard/monthly-payroll'}>
                <MoveLeft /> بازگشت
              </Link>
            </Button>
          </NavbarActions>
        </Navbar>
        <PayrollItemContent item={item} isLoading={isLoading} />
      </Container>
    </>
  )
}
