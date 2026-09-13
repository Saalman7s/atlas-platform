// بازطراحی ۱۴۰۵/۰۶/۱۹ — «ترکیب محصولات» (قبلاً «فرمول‌های تولید»).
//
// ⚠️ الگوی این صفحه دقیقاً `/barcode-assign` است — چون خودِ سعید به آن ارجاع داد: فهرستی
// از **محصولات** (نه یک سند مستقل و نام‌دار) که برای هرکدام مشخص می‌کنی «از چه چیزی
// به دست می‌آید». هر محصول حداکثر یک ترکیب دارد.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { CompositionList } from './components/composition-list'

export const metadata = { title: 'ترکیب محصولات | بازار' }

export default async function ProductCompositionPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">ترکیب محصولات</h1>
          <span className="text-sm text-muted-foreground">
            برای هر محصول مشخص کنید از چه مواد و مقداری به دست می‌آید — سند تولید بعداً
            خودکار از همین‌جا مقداردهی می‌شود
          </span>
        </div>
        <Button variant="outline" asChild>
          <Link href="/production">
            <KeenIcon icon="arrow-right" className="size-4" />
            سندهای تولید
          </Link>
        </Button>
      </div>

      <CompositionList />
    </Container>
  )
}
