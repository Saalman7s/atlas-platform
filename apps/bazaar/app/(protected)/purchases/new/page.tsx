// فاز ۱۷ گام ۱ — ثبت فاکتور خرید جدید.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { PurchaseForm } from '../components/purchase-form'

export const metadata = { title: 'فاکتور خرید جدید | بازار' }

export default async function NewPurchasePage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">فاکتور خرید جدید</h1>
          <span className="text-sm text-muted-foreground">
            اقلام و قیمت‌ها را از روی فاکتور تأمین‌کننده وارد کنید
          </span>
        </div>
        <Button variant="outline" asChild>
          <Link href="/purchases">
            <KeenIcon icon="arrow-right" className="size-4" />
            بازگشت به فهرست
          </Link>
        </Button>
      </div>

      <PurchaseForm />
    </Container>
  )
}
