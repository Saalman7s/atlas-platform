// فاز ۱۷ گام ۳ — فرمول‌های تولید.
//
// ⚠️ فرمول **اختیاری** است (سند بند ۳-۳): تولید موردی بدون فرمول باید ممکن باشد. این
// صفحه فقط برای قالب‌هایی است که تکرار می‌شوند — «سه‌شیره ۹۰۰ گرمی»، «روغن زرد از کره».
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import Link from 'next/link'
import { authOptions } from '@/lib/auth'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { RecipeList } from './components/recipe-list'

export const metadata = { title: 'فرمول‌های تولید | بازار' }

export default async function RecipesPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">فرمول‌های تولید</h1>
          <span className="text-sm text-muted-foreground">
            قالب قابل استفادهٔ مجدد — فقط مقادیر سند تولید را پیش‌فرض پر می‌کند
          </span>
        </div>
        <Button variant="outline" asChild>
          <Link href="/production">
            <KeenIcon icon="arrow-right" className="size-4" />
            سندهای تولید
          </Link>
        </Button>
      </div>

      <RecipeList />
    </Container>
  )
}
