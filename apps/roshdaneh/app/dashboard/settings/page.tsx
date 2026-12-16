'use client'

import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { ChevronLeft } from 'lucide-react'

const items = [
  { href: '/dashboard/settings/devices', label: 'دستگاه‌ها' },
  { href: '/dashboard/settings/privacy', label: 'حریم خصوصی و امنیت' },
  { href: '/dashboard/settings/special', label: 'گزینه‌های ویژه' },
  { href: '/dashboard/settings/integrations', label: 'یکپارچه‌سازی‌ها' },
  { href: '/dashboard/settings/find-friends', label: 'یافتن دوستان' },
  { href: '/dashboard/register-level2', label: 'احراز هویت سطح ۲' },
  { href: '/dashboard/settings/payment-cards', label: 'کارت‌های واریز اعتکاف' },
  { href: '/dashboard/settings/two-step', label: 'احراز هویت دومرحله‌ای' },
  { href: '/dashboard/settings/payment-cards', label: 'کارت‌های واریز اعتکاف' },
]

export default function SettingsPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">تنظیمات</h1>
      <div className="space-y-2">
        {items.map((it) => (
          <Link key={it.href} href={it.href}>
            <Card className="hover:shadow-md">
              <CardContent className="flex items-center justify-between p-4">
                <span className="font-bold">{it.label}</span>
                <ChevronLeft className="h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}