// فاز ۲۴ گام ۲ / کارت ۱۷ — اقدام‌های وضعیت سند: گذار (ت۲۹)، حذف (ت۳۰)، سند اصلاحی (ت۲۳).
//
// 🔴 بند «باید» کارت ۱۷: گذاری که مجاز نیست اصلاً رندر نمی‌شود — نه رندر و بعد خطا.
// منبع مجاز/غیرمجاز فقط canTransition/isDeletable (کارت ۱۳) است، هیچ `if (status ===
// 'FINALIZED')` پراکندهٔ تازه‌ای اینجا نوشته نمی‌شود به‌جز خودِ «سند اصلاحی» که اصلاً
// گذار وضعیت نیست (سند تازه می‌سازد، همان قاعدهٔ ۲ بخش ۴ سند).
//
// Source: apps/bazaar/app/(protected)/accounting/chart-of-accounts/components/account-tree.tsx
// (الگوی AlertDialog تأیید حذف).
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  KeenIcon,
} from '@atlas/ui'
import {
  canTransition,
  isDeletable,
  JOURNAL_ENTRY_STATUS_LABELS,
  type JournalEntryStatus,
} from '@/lib/accounting/journal/status'
import { useDeleteJournalEntry, useReverseJournalEntry, useTransitionJournalEntryStatus } from '../lib/mutations'

const STATUS_ORDER: readonly JournalEntryStatus[] = ['DRAFT', 'REVIEWED', 'APPROVED', 'FINALIZED']

export function JournalEntryActions({ id, status }: { id: string; status: JournalEntryStatus }) {
  const router = useRouter()
  const [deleteOpen, setDeleteOpen] = useState(false)

  const transition = useTransitionJournalEntryStatus(id)
  const del = useDeleteJournalEntry()
  const reverse = useReverseJournalEntry(id)

  // فقط وضعیت‌های مجاور مجاز — canTransition خودش از FINALIZED هر خروجی را رد می‌کند،
  // پس برای سند قطعی‌شده این آرایه همیشه خالی است (بند «باید»: فقط سند اصلاحی می‌ماند).
  const candidates = STATUS_ORDER.filter((to) => canTransition(status, to))

  return (
    <div className="flex flex-wrap items-center gap-2">
      {candidates.map((to) => (
        <Button
          key={to}
          type="button"
          variant="outline"
          size="sm"
          disabled={transition.isPending}
          onClick={() => transition.mutate(to)}
        >
          انتقال به «{JOURNAL_ENTRY_STATUS_LABELS[to]}»
        </Button>
      ))}

      {status === 'FINALIZED' && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={reverse.isPending}
          onClick={async () => {
            const res = await reverse.mutateAsync()
            router.push(`/accounting/journal-entries/${res.data.id}/edit`)
          }}
        >
          <KeenIcon icon="arrow-right-left" className="size-3.5" />
          سند اصلاحی
        </Button>
      )}

      {isDeletable(status) && (
        <>
          <Button type="button" variant="outline" size="sm" disabled={del.isPending} onClick={() => setDeleteOpen(true)}>
            <KeenIcon icon="trash" className="size-3.5" />
            حذف
          </Button>
          <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>حذف سند</AlertDialogTitle>
                <AlertDialogDescription>
                  این سند پیش‌نویس برای همیشه حذف می‌شود. این عمل بازگشت‌پذیر نیست.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>انصراف</AlertDialogCancel>
                <AlertDialogAction
                  onClick={async () => {
                    await del.mutateAsync(id)
                    setDeleteOpen(false)
                    router.push('/accounting/journal-entries')
                  }}
                >
                  حذف
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  )
}
