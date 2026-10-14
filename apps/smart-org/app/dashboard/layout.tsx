// Source: apps/mizban/app/dashboard/layout.tsx
//
// پوسته‌ی دمو۱ (سایدبار + هدر + فوتر) دور هر صفحه‌ی `/dashboard/**`.
// `a03e6fcb` اسکلت اپ را بدون این فایل commit کرده بود؛ نتیجه‌اش این بود که
// هیچ سایدباری رندر نمی‌شد و چون `<body>` در `app/layout.tsx` کلاس `flex` دارد،
// هر صفحه باید خودش یک wrapper ی `flex-col` می‌ساخت (کارت ۱۰ ی chat).
import { DashboardLayout as Layout } from '@/components/layouts/dashboard-layout'

export default function RootDashboardLayout({ children }: { children: React.ReactNode }) {
  return <Layout>{children}</Layout>
}
