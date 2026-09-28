// فاز ۲۴ گام ۲ / کارت ۱۷ — نمای ویرایش سند: وضعیت + اقدام‌ها بالا، فرم یا پیام
// «قطعی‌شده» پایین.
//
// ⚠️ journal-entry-detail.tsx (نمای خواندنی سند، مسیر [id]/components/**) مال کارت ۱۶
// است و این کامپوننت را import نمی‌کند — یعنی JournalEntryActions فعلاً فقط از همین
// صفحهٔ ویرایش قابل دسترس است، نه از نمای سند. گزارش کارت ۱۷ این را به مدیر (BZR-M5)
// گفته؛ افزودن یک دکمهٔ «ویرایش/وضعیت» به نمای سند کار یک ادیت یک‌خطی بیرون مسیر این
// کارت است.
'use client'

import Link from 'next/link'
import { Button, Card, KeenIcon, PageShell, Skeleton } from '@atlas/ui'
import { isEditable } from '@/lib/accounting/journal/status'
import { useJournalEntryDetail } from '../../hooks/use-journal-entries'
import { JournalEntryActions } from '../../components/journal-entry-actions'
import { JournalEntryForm } from '../../components/journal-entry-form'
import { JournalEntryStatusBadge } from '../../components/journal-entry-status-badge'

export function JournalEntryEditView({ id }: { id: string }) {
  const { data, isLoading, error } = useJournalEntryDetail(id)
  const entry = data?.data

  return (
    <PageShell
      title="ویرایش سند حسابداری"
      description={entry ? `سند شمارهٔ ${entry.number}` : undefined}
      actions={
        <Button variant="outline" size="sm" asChild>
          <Link href={`/accounting/journal-entries/${id}`}>
            <KeenIcon icon="arrow-right" className="size-4" />
            بازگشت به نمای سند
          </Link>
        </Button>
      }
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : error || !entry ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-destructive">{error?.message ?? 'سند پیدا نشد یا دسترسی ندارید.'}</p>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">وضعیت فعلی:</span>
              <JournalEntryStatusBadge status={entry.status} />
            </div>
            <JournalEntryActions id={entry.id} status={entry.status} />
          </Card>

          {isEditable(entry.status) ? (
            <JournalEntryForm mode="edit" entry={entry} />
          ) : (
            // ت۲۹: FINALIZED یعنی هیچ update مستقیمی — فرم اصلاً رندر نمی‌شود، فقط
            // «سند اصلاحی» بالا (بند «باید» کارت ۱۷: دکمه‌های ویرایش/حذف ناپدید می‌شوند).
            <Card className="p-8 text-center space-y-2">
              <p className="text-sm text-foreground">این سند قطعی‌شده است و قابل ویرایش نیست.</p>
              <p className="text-xs text-muted-foreground">
                برای اصلاح، از «سند اصلاحی» بالا استفاده کنید — یک سند تازهٔ پیش‌نویس با ردیف‌های معکوس ساخته می‌شود.
              </p>
            </Card>
          )}
        </div>
      )}
    </PageShell>
  )
}
