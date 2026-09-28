// فاز ۲۴ گام ۲ / کارت ۱۶ — نمای یک سند حسابداری.
// Source: apps/bazaar/app/(protected)/accounting/fiscal-year/page.tsx (الگوی getServerSession + guard)
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Button, PageShell } from '@atlas/ui'
import { JournalEntryDetail } from './components/journal-entry-detail'

export const metadata = { title: 'نمای سند | بازار' }

export default async function JournalEntryPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  const { id } = await params

  return (
    <PageShell
      title="نمای سند حسابداری"
      description="جزئیات سند، ردیف‌ها و توازن بدهکار/بستانکار"
      actions={
        <Button variant="outline" size="sm" asChild>
          <Link href="/accounting/journal-entries">بازگشت به اسناد</Link>
        </Button>
      }
    >
      <JournalEntryDetail id={id} />
    </PageShell>
  )
}
