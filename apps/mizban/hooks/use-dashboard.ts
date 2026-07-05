// Source: apps/etebar/hooks/use-expenses.ts (الگوی react-query queries)
import { useQuery } from '@tanstack/react-query'

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: async () => {
      const res = await fetch('/api/dashboard/stats')
      if (!res.ok) throw new Error('خطا در دریافت آمار')
      return res.json()
    },
  })
}

export function usePersonsList(params: { search: string; status?: string; page: number; pageSize: number }) {
  return useQuery({
    queryKey: ['dashboard', 'persons', params],
    queryFn: async () => {
      const qs = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
        ...(params.search ? { search: params.search } : {}),
        ...(params.status ? { status: params.status } : {}),
      })
      const res = await fetch(`/api/dashboard/persons?${qs}`)
      if (!res.ok) throw new Error('خطا در دریافت فهرست افراد')
      return res.json()
    },
  })
}
