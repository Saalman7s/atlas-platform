// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/page-menu.tsx
'use client'

import { NavbarMenu } from '@/partials/navbar/navbar-menu'

interface ContractPageMenuProps {
  contractId: string
}

export function ContractPageMenu({ contractId }: ContractPageMenuProps) {
  const menuItems = [
    {
      title: 'اطلاعات کلی',
      path: `/dashboard/contracts/${contractId}/overview`,
    },
    {
      title: 'پرسنل',
      path: `/dashboard/contracts/${contractId}/personnel`,
    },
    {
      title: 'فیش‌های حقوقی',
      path: `/dashboard/contracts/${contractId}/payslips`,
    },
    {
      title: 'تنظیمات',
      path: `/dashboard/contracts/${contractId}/settings`,
    },
  ]

  return <NavbarMenu items={menuItems} />
}
