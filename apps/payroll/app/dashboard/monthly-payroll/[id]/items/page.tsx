// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/logs/page.tsx
'use client'

import { usePayroll } from '../components/payroll-context'
import { PayrollItemsTable } from '../components/payroll-items-table'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export default function PayrollItemsPage() {
  const { payroll, isLoading } = usePayroll()

  if (isLoading || !payroll) {
    return (
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-96 w-full" />
        </CardContent>
      </Card>
    )
  }

  return <PayrollItemsTable payrollId={payroll.id} />
}
