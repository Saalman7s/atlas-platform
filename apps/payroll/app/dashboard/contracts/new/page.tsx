// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ContractFormSheet } from '../components/contract-form-sheet'

export default function NewContractPage() {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    // Starts closed then opens on mount so the Sheet's entrance transition plays
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(true)
  }, [])

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen)
    if (!isOpen) {
      router.push('/dashboard/contracts')
    }
  }

  return <ContractFormSheet mode="new" open={open} onOpenChange={handleOpenChange} />
}
