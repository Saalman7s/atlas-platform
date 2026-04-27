// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/page.tsx
'use client'

import { use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { MoveLeft } from 'lucide-react'
import { Button } from '@atlas/ui'
import { Container } from '@/components/common/container'
import { Navbar, NavbarActions } from '@/partials/navbar/navbar'
import { PayrollPageMenu } from './components/payroll-page-menu'
import { PayrollProvider } from './components/payroll-context'
import PayrollHero from './components/payroll-hero'

export default function MonthlyPayrollLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>
  children: React.ReactNode
}) {
  const { id } = use(params)
  const router = useRouter()

  const { data: payroll, isLoading } = useQuery({
    queryKey: ['monthly-payroll', id],
    queryFn: async () => {
      const response = await fetch(`/api/monthly-payroll/${id}`)

      if (response.status === 404) {
        router.push('/dashboard/monthly-payroll')
      }

      if (!response.ok) {
        const { message } = await response.json()
        throw new Error(message)
      }

      const json = await response.json()
      return json.data
    },
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  })

  return (
    <PayrollProvider payroll={payroll} isLoading={isLoading}>
      <PayrollHero payroll={payroll} isLoading={isLoading} />
      <Container>
        <Navbar>
          <PayrollPageMenu payrollId={id} />
          <NavbarActions>
            <Button asChild variant="outline">
              <Link href="/dashboard/monthly-payroll">
                <MoveLeft /> بازگشت
              </Link>
            </Button>
          </NavbarActions>
        </Navbar>
        {children}
      </Container>
    </PayrollProvider>
  )
}
