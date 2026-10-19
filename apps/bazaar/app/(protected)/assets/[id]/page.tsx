// فاز ۲۱ — جزئیات دارایی ثابت: کارت دارایی، جدول استهلاک، واگذاری (کارت ۱۱).
//
// ق۱۳ فاز ۱۷ (الگو): گارد سمت سرور فقط ADMIN/SUPER_ADMIN — roles در config/menu.ts
// دروازه نیست، فقط آیتم منو را پنهان می‌کند.
// Source: apps/bazaar/app/(protected)/periods/[id]/page.tsx (همان الگوی گارد+اسکلت).
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { AssetDetail } from './components/asset-detail'

export const metadata = { title: 'جزئیات دارایی ثابت | بازار' }

export default async function AssetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  const { id } = await params

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">دارایی ثابت</h1>
          <span className="text-sm text-muted-foreground">
            کارت دارایی، جدول استهلاک ماهانه و واگذاری
          </span>
        </div>
        <Button variant="outline" asChild>
          <Link href="/assets">
            <KeenIcon icon="arrow-right" className="size-4" />
            بازگشت به دفتر دارایی
          </Link>
        </Button>
      </div>

      <AssetDetail id={id} />
    </Container>
  )
}
