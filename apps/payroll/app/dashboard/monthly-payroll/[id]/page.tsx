// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx
'use client'

import { usePayroll } from './components/payroll-context'
import PayrollSummary from './components/payroll-summary'
import PayrollActions from './components/payroll-actions'

export default function MonthlyPayrollDetailPage() {
  const { payroll, isLoading } = usePayroll()

  return (
    <div className="space-y-10">
      <PayrollSummary payroll={payroll} isLoading={isLoading} />
      <PayrollActions payroll={payroll} isLoading={isLoading} />
    </div>
  )
}
