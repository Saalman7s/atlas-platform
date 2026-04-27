// Source: apps/payroll/app/dashboard/monthly-payroll/components/monthly-payroll-list.tsx
'use client'

import MonthlyPayrollList from '@/app/dashboard/monthly-payroll/components/monthly-payroll-list'
import { useContract } from '../components/contract-context'

export default function PayslipsPage() {
  const { contract } = useContract()
  
  if (!contract) return null

  return <MonthlyPayrollList contractId={contract.id} hideImportButton={true} />
}
