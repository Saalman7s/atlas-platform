// فاز ۱۷ گام ۳ — ثبت سند تولید جدید.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { ProductionForm } from '../components/production-form'

export const metadata = { title: 'سند تولید جدید | بازار' }

export default async function NewProductionPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-foreground">سند تولید جدید</h1>
        <span className="text-sm text-muted-foreground">
          فرآوری، بسته‌بندی یا لیبل‌زنی — همان یک فرم برای هر سه
        </span>
      </div>

      <ProductionForm />
    </Container>
  )
}
