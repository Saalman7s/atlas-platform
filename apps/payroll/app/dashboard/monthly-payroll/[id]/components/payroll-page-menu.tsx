// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/page-menu.tsx
'use client'

import { NavbarMenu } from '@/partials/navbar/navbar-menu'

interface PayrollPageMenuProps {
  payrollId: string
}

export function PayrollPageMenu({ payrollId }: PayrollPageMenuProps) {
  const menuItems = [
    {
      title: 'جزئیات',
      path: `/dashboard/monthly-payroll/${payrollId}`,
    },
    {
      title: 'فیش‌های حقوقی',
      path: `/dashboard/monthly-payroll/${payrollId}/items`,
    },
  ]

  return <NavbarMenu items={menuItems} />
}
