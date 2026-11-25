// sms/layout.tsx — ETB-M28 — گارد نقش برای تمام زیرمسیرهای /dashboard/sms
// الگو از apps/etebar/app/dashboard/settings/page.tsx
// [id]/page.tsx از نوع 'use client' است؛ این layout سرور ریدایرکت را یک‌جا پوشش می‌دهد.

import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/current-user'
import { Role } from '@/lib/db'

export default async function SmsLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser()
  if (!user) redirect('/login')
  const allowedRoles: Role[] = [Role.SUPER_ADMIN, Role.ADMIN]
  if (!allowedRoles.includes(user.role)) redirect('/dashboard')
  return <>{children}</>
}
