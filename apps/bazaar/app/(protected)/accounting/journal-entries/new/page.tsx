// فاز ۲۴ گام ۲ / کارت ۱۷ — سند حسابداری جدید.
// Source: apps/bazaar/app/(protected)/accounting/journal-entries/page.tsx (الگوی guard) +
// apps/bazaar/app/(protected)/purchases/new/page.tsx (الگوی صفحهٔ فرم تمام‌عرض)
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Button, KeenIcon, PageShell } from '@atlas/ui'
import { JournalEntryForm } from '../components/journal-entry-form'

export const metadata = { title: 'سند حسابداری جدید | بازار' }

export default async function NewJournalEntryPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell
      title="سند حسابداری جدید"
      description="ثبت سند دوطرفهٔ جدید — جمع بدهکار باید با جمع بستانکار برابر باشد"
      actions={
        <Button variant="outline" size="sm" asChild>
          <Link href="/accounting/journal-entries">
            <KeenIcon icon="arrow-right" className="size-4" />
            بازگشت به اسناد
          </Link>
        </Button>
      }
    >
      <JournalEntryForm mode="new" />
    </PageShell>
  )
}
