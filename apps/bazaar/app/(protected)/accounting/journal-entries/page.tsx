// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۲) — سند حسابداری.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { JournalEntriesTable } from './components/journal-entries-table'

export const metadata = { title: 'اسناد حسابداری | بازار' }

export default async function JournalEntriesPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell
      title="اسناد حسابداری"
      description="ثبت، بررسی، تأیید و قطعی‌کردن سند دوطرفه"
      comingSoon
      expectedSprint="۲۴"
    >
      <ComingSoon
        variant="overlay"
        title="سند حسابداری دوطرفه"
        expectedSprint="۲۴"
        icon="notepad-edit"
        description="هر سند باید متوازن باشد (جمع بدهکار = جمع بستانکار). سند قطعی‌شده ویرایش نمی‌شود، فقط سند اصلاحی می‌خورد."
        bullets={[
          'وضعیت‌ها: پیش‌نویس → بررسی‌شده → تأییدشده → قطعی‌شده',
          'شمارهٔ سند + شمارهٔ عطف + تاریخ جلالی + شرح + پیوست',
          'کنترل توازن بدهکار/بستانکار پیش از ذخیره',
          'پست خودکار از فروش، خرید، دریافت و پرداخت (موتور سندساز)',
        ]}
      >
        <JournalEntriesTable />
      </ComingSoon>
    </PageShell>
  )
}
