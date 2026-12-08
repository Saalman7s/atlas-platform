// Source: apps/etebar/hooks/use-expenses.ts (الگوی react-query queries)
import { useQuery } from '@tanstack/react-query'

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: async () => {
      const res = await fetch('/api/hosting/dashboard/stats')
      if (!res.ok) throw new Error('خطا در دریافت آمار')
      return res.json()
    },
  })
}

export function usePlannedAttendance() {
  return useQuery({
    queryKey: ['dashboard', 'stats', 'planned-attendance'],
    queryFn: async () => {
      const res = await fetch('/api/hosting/dashboard/stats/planned-attendance')
      if (!res.ok) throw new Error('خطا در دریافت آمار حضور اعلامی')
      return res.json()
    },
  })
}

export function useMealCountsByDay() {
  return useQuery({
    queryKey: ['dashboard', 'stats', 'meal-counts-by-day'],
    queryFn: async () => {
      const res = await fetch('/api/hosting/dashboard/stats/meal-counts-by-day')
      if (!res.ok) throw new Error('خطا در دریافت آمار روزانه‌ی وعده‌های غذایی')
      return res.json()
    },
  })
}

export function usePersonsList(params: {
  eventId?: string
  search: string
  status?: string
  registrationStatus?: string
  gender?: string
  ageGroup?: string
  hasCard?: string
  isSupervisor?: string
  presenceStatus?: string
  sortBy?: string
  sortOrder?: string
  page: number
  pageSize: number
}) {
  return useQuery({
    queryKey: ['dashboard', 'persons', params],
    queryFn: async () => {
      const qs = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
        ...(params.eventId ? { eventId: params.eventId } : {}),
        ...(params.search ? { search: params.search } : {}),
        ...(params.status ? { status: params.status } : {}),
        ...(params.registrationStatus ? { registrationStatus: params.registrationStatus } : {}),
        ...(params.gender ? { gender: params.gender } : {}),
        ...(params.ageGroup ? { ageGroup: params.ageGroup } : {}),
        ...(params.hasCard ? { hasCard: params.hasCard } : {}),
        ...(params.isSupervisor ? { isSupervisor: params.isSupervisor } : {}),
        ...(params.presenceStatus ? { presenceStatus: params.presenceStatus } : {}),
        ...(params.sortBy ? { sortBy: params.sortBy } : {}),
        ...(params.sortOrder ? { sortOrder: params.sortOrder } : {}),
      })
      const res = await fetch(`/api/hosting/dashboard/persons?${qs}`)
      if (!res.ok) throw new Error('خطا در دریافت فهرست افراد')
      return res.json()
    },
  })
}
