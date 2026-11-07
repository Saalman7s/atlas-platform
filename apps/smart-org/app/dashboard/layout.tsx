// Source: apps/mizban/app/dashboard/layout.tsx
//
// پوسته‌ی دمو۱ (سایدبار + هدر + فوتر) دور هر صفحه‌ی `/dashboard/**`.
// `a03e6fcb` اسکلت اپ را بدون این فایل commit کرده بود؛ نتیجه‌اش این بود که
// هیچ سایدباری رندر نمی‌شد و چون `<body>` در `app/layout.tsx` کلاس `flex` دارد،
// هر صفحه باید خودش یک wrapper ی `flex-col` می‌ساخت (کارت ۱۰ ی chat).
//
// کارت ۶۶: دسترسی به کنسول از DB + scopeFor (نه JWT) تعیین می‌شود و از طریق
// ConsoleAccessProvider به SidebarMenu می‌رسد — نقش در کلاینت حدس زده نمی‌شود.
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'
import { scopeFor } from '@/lib/console/auth'
import { DashboardLayout as Layout } from '@/components/layouts/dashboard-layout'
import { ConsoleAccessProvider } from '@/components/layouts/console-access-context'

export default async function RootDashboardLayout({ children }: { children: React.ReactNode }) {
  // کاربر احراز نشده — layout باز می‌ماند (redirect در requireAuth ی هر صفحه است).
  const user = await currentUser()
  let showConsole = false
  if (user?.id) {
    const dbUser = await db.user.findUnique({ where: { id: user.id }, select: { linuxUser: true } })
    showConsole = scopeFor({
      role: user.role ?? 'MEMBER',
      isPlatformAdmin: Boolean(user.isPlatformAdmin),
      linuxUser: dbUser?.linuxUser ?? null,
    }) !== null
  }

  return (
    <ConsoleAccessProvider showConsole={showConsole}>
      <Layout>{children}</Layout>
    </ConsoleAccessProvider>
  )
}
