'use client'

import { useQuery } from '@tanstack/react-query'

interface PersonnelInfo {
  id: string
  firstName: string
  lastName: string
  nationalCode: string
  personnelCode: string
  mobile: string
}

export function usePersonnelSession() {
  const { data, isLoading } = useQuery<{ data: PersonnelInfo }>({
    queryKey: ['personnel-session'],
    queryFn: async () => {
      const res = await fetch('/api/portal/me')
      if (!res.ok) throw new Error('Failed to fetch')
      return res.json()
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
  })

  return {
    personnel: data?.data,
    isLoading,
  }
}
