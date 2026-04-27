// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/logs/page.tsx
'use client'

import { useContract } from '../components/contract-context'
import PersonnelList from './components/personnel-list'

export default function Page() {
  const { isLoading } = useContract()

  return isLoading ? (
    <div className="flex items-center justify-center py-10">
      <div className="text-muted-foreground">در حال بارگذاری...</div>
    </div>
  ) : (
    <PersonnelList />
  )
}
