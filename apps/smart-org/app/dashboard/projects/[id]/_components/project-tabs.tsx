// Source: vendor/metronic/metronic-tailwind-react-concepts/app/crm/company/
// company-records.tsx:22 (`Tabs`/`TabsList`/`TabsTrigger`) و الگوی درون‌مخزنی
// apps/etebar/app/dashboard/personnel/[id]/layout.tsx (تب = `Link`، فعال‌شدن از
// `usePathname`، نه state ی داخلی).
//
// drift ها: `@/components/ui/*` ⇒ `@atlas/ui`؛ تب‌های mock ی CRM (Notes، Files،
// Emails) حذف و سه تب واقعی ی این دامنه مانده؛ محتوای تب‌ها صفحه‌ی مستقل Next
// است نه `TabsContent` (چون تسک‌ها و ساعت‌ها داده‌ی سمت سرور خودشان را دارند).
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { KeenIcon, Tabs, TabsList, TabsTrigger } from '@atlas/ui'

export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname()
  const base = `/dashboard/projects/${encodeURIComponent(projectId)}`

  const routes = [
    { key: 'overview', title: 'نمای کلی', icon: 'chart-line', path: base },
    // کارت ۷ صفحه‌ی `[id]/tasks` را می‌سازد؛ تا فرود آن این لینک ۴۰۴ می‌دهد
    // (همان قاعده‌ی کامنت‌های `config/menu.ts`).
    { key: 'tasks', title: 'تسک‌ها', icon: 'notepad', path: `${base}/tasks` },
    // کارت ۸ صفحه‌ی `projects/timesheets` را می‌سازد؛ تا فرود آن ۴۰۴ می‌دهد.
    {
      key: 'timesheets',
      title: 'ساعت‌ها',
      icon: 'calendar',
      path: `/dashboard/projects/timesheets?project=${encodeURIComponent(projectId)}`,
    },
  ]

  // تب فعال از مسیر می‌آید، نه از state — رفت‌وبرگشت مرورگر هم درست می‌ماند.
  const active =
    pathname === base
      ? 'overview'
      : pathname.startsWith(`${base}/tasks`)
        ? 'tasks'
        : pathname.startsWith('/dashboard/projects/timesheets')
          ? 'timesheets'
          : 'overview'

  return (
    <Tabs value={active}>
      <TabsList>
        {routes.map((route) => (
          <TabsTrigger key={route.key} value={route.key} asChild>
            <Link href={route.path}>
              <KeenIcon icon={route.icon} className="me-1.5" />
              {route.title}
            </Link>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
