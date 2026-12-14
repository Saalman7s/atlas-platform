'use client'

import { useQuery } from '@tanstack/react-query'
import { Activity, ClipboardList, ShieldCheck, UserRoundCheck, Users } from 'lucide-react'
import type { GovernanceNavigation } from '@/lib/governance/navigation'

export const governanceNavigationKey = ['governance-navigation']
export const governanceLinks = [
  { capability: 'attendance', href: '/dashboard/roshdaneh/attendance', label: 'حضور و غیاب باشگاه', Icon: Activity },
  { capability: 'personalAttendance', href: '/dashboard/roshdaneh/attendance/me', label: 'حضور من', Icon: UserRoundCheck },
  { capability: 'lists', href: '/dashboard/roshdaneh/attendance/lists', label: 'فهرست‌های مستقل', Icon: ClipboardList },
  { capability: 'guardian', href: '/dashboard/roshdaneh/attendance/children', label: 'داشبورد سرپرست', Icon: Users },
  { capability: 'guardianManagement', href: '/dashboard/roshdaneh/attendance/children/manage', label: 'مدیریت پیوندهای سرپرستی', Icon: Users },
  { capability: 'scopedRoles', href: '/dashboard/roshdaneh/governance', label: 'نقش‌ها و جایگاه‌ها', Icon: ShieldCheck },
  { capability: 'registrationReview', href: '/dashboard/registration/review', label: 'بررسی عضویت', Icon: UserRoundCheck },
] as const satisfies readonly { capability: keyof GovernanceNavigation; href: string; label: string; Icon: typeof ShieldCheck }[]

export function useGovernanceNavigation(enabled = true) {
  const query = useQuery({
    queryKey: governanceNavigationKey, enabled, staleTime: 0, gcTime: 0, retry: false,
    refetchOnWindowFocus: 'always', refetchInterval: 60_000,
    queryFn: async ({ signal }) => {
      const result = await fetch('/api/governance/navigation', { signal, cache: 'no-store' })
      if (!result.ok) throw new Error('دریافت دسترسی‌ها انجام نشد.')
      return result.json() as Promise<GovernanceNavigation>
    },
  })
  return query.isError || !enabled ? undefined : query.data
}
