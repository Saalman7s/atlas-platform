// زبانه‌های بخش «حساب کاربری».
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/page-navbar.tsx`
// (+ `account-shell.tsx` که همان نوار را با `Link` و `usePathname` می‌سازد).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/settings-plain.html
// (بلوک `navbar` بالای صفحه‌های account).
//
// drift ها از شبک، همه آگاهانه:
//  1) شبک نوار را از `MENU_SIDEBAR` پیدا می‌کند (`find(item => item.children
//     ?.some(c => c.path?.startsWith('/account')))`). این‌جا منبع، صادره‌ی
//     صریح `accountMenu` ی `config/menu.ts` است — جست‌وجوی حدسی روی منوی
//     سایدبار لازم نیست و با تغییر منو نمی‌شکند.
//  2) `Tabs/TabsList/TabsTrigger` ی `@atlas/ui` به‌جای `div` های دست‌ساز شبک —
//     همان الگوی درون‌مخزنی `projects/[id]/_components/project-tabs.tsx`
//     (قاعده‌ی ۰: نوار تب دست‌ساز نمی‌سازیم).
//  3) `settings?.layout === 'main'` ی شبک حذف شد: این اپ یک قالب دارد.
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { KeenIcon, Tabs, TabsList, TabsTrigger } from '@atlas/ui'
import { accountMenu } from '@/config/menu'

export function AccountTabs() {
  const pathname = usePathname()

  // زبانه‌ی فعال از مسیر می‌آید نه از state — رفت‌وبرگشت مرورگر درست می‌ماند.
  // طولانی‌ترین مسیرِ منطبق برنده است تا `/account/profile` زبانه‌ی
  // `/account` را فعال نکند.
  const active =
    accountMenu
      .filter((item) => item.path && (pathname === item.path || pathname.startsWith(`${item.path}/`)))
      .sort((a, b) => (b.path?.length ?? 0) - (a.path?.length ?? 0))[0]?.path ?? ''

  return (
    <Tabs value={active}>
      <TabsList>
        {accountMenu.map((item) => (
          <TabsTrigger key={item.path} value={item.path ?? ''} asChild>
            <Link href={item.path ?? '#'}>
              {item.icon && <KeenIcon icon={item.icon} className="me-1.5" />}
              {item.title}
            </Link>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
