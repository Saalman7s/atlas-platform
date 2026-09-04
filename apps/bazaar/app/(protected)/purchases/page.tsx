// فاز ۱۷ گام ۱ — فهرست فاکتورهای خرید.
// Source: apps/bazaar/app/(protected)/users/page.tsx (محافظت سمت سرور + Container/Toolbar)
//
// ⚠️ تلهٔ ۶-۸ سند: قیمت خرید و بدهی تأمین‌کننده دادهٔ مالی‌اند — اپراتور صندوق نباید
// ببیند. گیت هم این‌جا (سمت سرور) هست، هم روی همهٔ متدهای /api/purchase-invoices.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { PurchaseList } from './components/purchase-list'

export const metadata = { title: 'فاکتورهای خرید | بازار' }

export default async function PurchasesPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">فاکتورهای خرید</h1>
          <span className="text-sm text-muted-foreground">
            سند خرید از تأمین‌کننده — مبنای موجودی، بدهی و بهای تمام‌شده
          </span>
        </div>
        <Button variant="mono" asChild>
          <Link href="/purchases/new">
            <KeenIcon icon="plus" className="size-4" />
            فاکتور خرید جدید
          </Link>
        </Button>
      </div>

      <PurchaseList />
    </Container>
  )
}
