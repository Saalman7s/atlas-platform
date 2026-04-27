// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-context.tsx
'use client'

import { createContext, ReactNode, useContext } from 'react'
import type { PayrollContract } from '@atlas/database/payroll'

interface ContractContextProps {
  contract: PayrollContract & {
    manager?: { name: string; nationalCode: string } | null
    _count?: { personnel: number }
  }
  isLoading: boolean
}

interface ContractProviderProps extends ContractContextProps {
  children: ReactNode
}

const ContractContext = createContext<ContractContextProps | undefined>(
  undefined
)

export const useContract = () => {
  const context = useContext(ContractContext)
  if (!context) {
    throw new Error('useContract must be used within a ContractProvider')
  }
  return context
}

export const ContractProvider = ({
  contract,
  isLoading,
  children,
}: ContractProviderProps) => {
  return (
    <ContractContext.Provider value={{ contract, isLoading }}>
      {children}
    </ContractContext.Provider>
  )
}
