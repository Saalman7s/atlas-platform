// فاز ۱۷ گام ۳ — فهرست سندهای تولید.
// Source: apps/bazaar/app/(protected)/purchases/page.tsx (محافظت سمت سرور + Container)
//
// ⚠️ تلهٔ ۶-۸ سند: بهای تمام‌شده دادهٔ مالی است — اپراتور صندوق نباید ببیند با چه بهایی
// تولید شده. گیت هم این‌جا (سمت سرور) هست، هم روی همهٔ متدهای /api/production-orders.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { ProductionList } from './components/production-list'

export const metadata = { title: 'تولید و بسته‌بندی | بازار' }

export default async function ProductionPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">تولید و بسته‌بندی</h1>
          <span className="text-sm text-muted-foreground">
            فرآوری، بسته‌بندی و لیبل‌زنی — مبنای موجودی و بهای تمام‌شدهٔ کالای تولیدی
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/product-composition">
              <KeenIcon icon="abstract-26" className="size-4" />
              ترکیب محصولات
            </Link>
          </Button>
          <Button variant="mono" asChild>
            <Link href="/production/new">
              <KeenIcon icon="plus" className="size-4" />
              سند تولید جدید
            </Link>
          </Button>
        </div>
      </div>

      <ProductionList />
    </Container>
  )
}
