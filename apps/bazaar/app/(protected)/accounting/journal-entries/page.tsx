// فاز ۲۴ گام ۲ / کارت ۱۶ — صفحهٔ اسناد حسابداری دفتر فعال.
// Source: apps/bazaar/app/(protected)/accounting/fiscal-year/page.tsx (الگوی guard + bookSetId empty state)
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { EmptyState, PageShell } from '@atlas/ui'
import { getBookSetFilter, type ApiUser } from '@/lib/api-helpers'
import { JournalEntriesList } from './components/journal-entries-list'

export const metadata = { title: 'اسناد حسابداری | بازار' }

export default async function JournalEntriesPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  // spec §2-10: اگر سازمان هنوز دفتری نساخته، صفحه راهنمایی می‌کند نه فهرست خالی.
  const bookSetId = await getBookSetFilter(session.user as unknown as ApiUser)

  return (
    <PageShell
      title="اسناد حسابداری"
      description="ثبت، بررسی، تأیید و قطعی‌کردن سند دوطرفه"
    >
      {!bookSetId ? (
        <EmptyState
          title="این سازمان هنوز دفتری ندارد"
          description="اسناد حسابداری به‌ازای دفتر (رسمی/غیررسمی) ثبت می‌شوند — ابتدا یک دفتر بسازید."
          actionLabel="رفتن به دفاتر"
          actionHref="/accounting/books"
        />
      ) : (
        <JournalEntriesList />
      )}
    </PageShell>
  )
}
