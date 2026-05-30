// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-context.tsx
'use client'

import { createContext, useContext, ReactNode } from 'react'

interface MonthlyPayroll {
  id: string
  month: number
  year: number
  workDays: number
  status: string
  importMethod: 'excel' | 'image'
  createdAt: string
  contract: {
    id: string
    name: string
    contractNumber?: string | null
    province?: string | null
    city: string
  }
}

interface PayrollContextType {
  payroll: MonthlyPayroll | undefined
  isLoading: boolean
}

const PayrollContext = createContext<PayrollContextType | undefined>(undefined)

export const PayrollProvider = ({ payroll, isLoading, children }: PayrollContextType & { children: ReactNode }) => {
  return <PayrollContext.Provider value={{ payroll, isLoading }}>{children}</PayrollContext.Provider>
}

export const usePayroll = () => {
  const context = useContext(PayrollContext)
  if (!context) throw new Error('usePayroll must be used within PayrollProvider')
  return context
}
