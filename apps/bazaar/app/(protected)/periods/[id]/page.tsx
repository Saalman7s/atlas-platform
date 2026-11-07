// فاز ۱۷ گام ۵ — یک دورهٔ مالی: بستن، اسنپ‌شات سود، جدول تقسیم سود، بازگشایی (کارت ۱۰).
//
// ق۱۳: گارد سمت سرور، فقط ADMIN/SUPER_ADMIN — یک اپراتور نباید ببیند چه کسی چقدر
// سود گرفته. `roles` در config/menu.ts دروازه نیست، فقط آیتم منو را پنهان می‌کند.
// Source: apps/bazaar/app/(protected)/purchases/[id]/page.tsx (همان الگوی گارد+اسکلت).
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { PeriodDetail } from './components/period-detail'

export const metadata = { title: 'دورهٔ مالی | بازار' }

export default async function PeriodDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  const { id } = await params

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">دورهٔ مالی</h1>
          <span className="text-sm text-muted-foreground">
            بستن دوره، سود دوره، تقسیم سود ذی‌نفعان و بازگشایی
          </span>
        </div>
        <Button variant="outline" asChild>
          <Link href="/periods">
            <KeenIcon icon="arrow-right" className="size-4" />
            بازگشت به فهرست
          </Link>
        </Button>
      </div>

      <PeriodDetail id={id} />
    </Container>
  )
}
