// پوستهٔ نمایشی CRM — کارت ۰۲: پروندهٔ یک مشتری (docs/bazaar/tasks/crm-demo/PACK.md).
//
// 🔴 این صفحه هم مثل فهرست، دادهٔ نمایشی نشان می‌دهد: نه کوئری دیتابیس دارد، نه
// صدا زدن API. پروندهٔ مشتری واقعی (فاز ۸ روادمپ) منتظر تصمیم حریم خصوصی است.
// به همین دلیل این‌جا هیچ فیلد شناسایی هویت و هیچ تصویر مدرکی وجود ندارد.
//
// Source (ساختار صفحهٔ جزئیات): apps/bazaar/app/(protected)/production/[id]/page.tsx
// (گیت نقش سمت سرور + Container + سرصفحهٔ عنوان/دکمهٔ بازگشت + کامپوننت کلاینت که
// فقط `id` می‌گیرد). عمداً همان قالب است و نه PageShell، چون صفحه‌های جزئیاتِ بازار
// همین شکل‌اند و دکمهٔ بازگشت جای ثابتی دارد.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { DemoDataBadge } from '../components/demo-data-badge'
import { CustomerDetail } from './components/customer-detail'

export const metadata = { title: 'پروندهٔ مشتری | بازار' }

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  // مانده حساب و سابقهٔ خرید، دادهٔ مالی است — همان گیتی که فهرست مشتریان دارد.
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  const { id } = await params

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center flex-wrap gap-2">
            <h1 className="text-xl font-bold text-foreground">پروندهٔ مشتری</h1>
            {/* نشان صداقت در سرصفحهٔ صفحه — روی هر سه تب دیده می‌شود */}
            <DemoDataBadge size="sm" />
          </div>
          <span className="text-sm text-muted-foreground">
            نمای کلی، سابقهٔ خرید و گردش حساب
          </span>
        </div>
        <Button variant="outline" asChild>
          <Link href="/customers">
            <KeenIcon icon="arrow-right" className="size-4" />
            بازگشت به فهرست
          </Link>
        </Button>
      </div>

      <CustomerDetail id={id} />
    </Container>
  )
}
