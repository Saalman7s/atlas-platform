// فاز ۲۴ گام ۲ / کارت ۱۶ — نمای کامل یک سند حسابداری (خواندنی).
// Source: apps/bazaar/app/(protected)/accounting/fiscal-year/components/fiscal-year-list.tsx (الگو)
'use client'

import Link from 'next/link'
import { toJalali } from '@atlas/persian-date'
import {
  Badge,
  Card,
  CardHeader,
  CardTable,
  ScrollArea,
  ScrollBar,
  Skeleton,
  KeenIcon,
} from '@atlas/ui'
import { useJournalEntryDetail } from '../../hooks/use-journal-entries'
import { formatRial } from '../../types'
import { JournalEntryStatusBadge } from '../../components/journal-entry-status-badge'
import { JournalEntryActions } from '../../components/journal-entry-actions'
import { SubsidiaryDisplay } from '../../components/subsidiary-display'
import { useStoreSettings } from '@/providers/store-settings-provider'

interface JournalEntryDetailProps {
  id: string
}

export function JournalEntryDetail({ id }: JournalEntryDetailProps) {
  const { data, isLoading, error } = useJournalEntryDetail(id)
  const { settings } = useStoreSettings()
  const entry = data?.data

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !entry) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-destructive">
          {error?.message ?? 'سند پیدا نشد یا دسترسی ندارید.'}
        </p>
      </Card>
    )
  }

  const totalDebit = formatRial(entry.totalDebit)
  const totalCredit = formatRial(entry.totalCredit)
  const isBalanced = entry.totalDebit === entry.totalCredit

  return (
    <div className="space-y-4">
      {/* هدر سند */}
      <Card className="p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">شمارهٔ سند</p>
            <p className="font-mono text-sm font-medium text-foreground">{entry.number}</p>
          </div>
          {entry.referenceNumber && (
            <div>
              <p className="text-xs text-muted-foreground mb-1">شمارهٔ عطف</p>
              <p className="font-mono text-sm text-foreground">{entry.referenceNumber}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-muted-foreground mb-1">تاریخ</p>
            <p className="font-mono text-sm text-foreground">{toJalali(entry.entryDate)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">دورهٔ مالی</p>
            <p className="text-sm text-foreground">{entry.fiscalYear.title}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">دفتر</p>
            <p className="text-sm text-foreground">{entry.bookSet.name}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">وضعیت</p>
            <JournalEntryStatusBadge status={entry.status} />
          </div>
          {entry.createdBy && (
            <div>
              <p className="text-xs text-muted-foreground mb-1">ثبت‌کننده</p>
              <p className="text-sm text-foreground">{entry.createdBy.name}</p>
            </div>
          )}
          {entry.finalizedAt && (
            <div>
              <p className="text-xs text-muted-foreground mb-1">تاریخ قطعی‌شدن</p>
              <p className="font-mono text-sm text-foreground">{toJalali(entry.finalizedAt)}</p>
            </div>
          )}
          {entry.sourceModule && (
            <div>
              <p className="text-xs text-muted-foreground mb-1">منبع</p>
              <Badge variant="secondary" appearance="light" size="sm">{entry.sourceModule}</Badge>
            </div>
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground mb-1">شرح</p>
          <p className="text-sm text-foreground">{entry.description}</p>
        </div>

        <div className="mt-4 pt-4 border-t border-border">
          <JournalEntryActions id={entry.id} status={entry.status} />
        </div>

        {/* سند اصلاحی */}
        {entry.reversalOf && (
          <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 text-sm">
            <KeenIcon icon="arrow-right-left" className="size-4 text-warning" />
            <span className="text-muted-foreground">سند اصلاحی برای:</span>
            <Link
              href={`/accounting/journal-entries/${entry.reversalOf.id}`}
              className="font-mono text-primary hover:underline"
            >
              {entry.reversalOf.number}
            </Link>
          </div>
        )}
        {entry.reversedBy && (
          <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 text-sm">
            <KeenIcon icon="arrow-right-left" className="size-4 text-info" />
            <span className="text-muted-foreground">اصلاح‌شده توسط:</span>
            <Link
              href={`/accounting/journal-entries/${entry.reversedBy.id}`}
              className="font-mono text-primary hover:underline"
            >
              {entry.reversedBy.number}
            </Link>
            <JournalEntryStatusBadge status={entry.reversedBy.status} />
          </div>
        )}
      </Card>

      {/* جدول ردیف‌های سند */}
      <Card>
        <CardHeader className="py-3.5">
          <h3 className="text-sm font-medium text-foreground">ردیف‌های سند</h3>
        </CardHeader>

        {/* دسکتاپ */}
        <CardTable className="hidden lg:grid">
          <ScrollArea>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-start ps-4 py-2.5 text-xs text-muted-foreground font-medium w-12">#</th>
                  <th className="text-start ps-3 py-2.5 text-xs text-muted-foreground font-medium w-32">کد سرفصل</th>
                  <th className="text-start ps-3 py-2.5 text-xs text-muted-foreground font-medium">نام سرفصل</th>
                  <th className="text-start ps-3 py-2.5 text-xs text-muted-foreground font-medium w-36">مرکز هزینه</th>
                  <th className="text-start ps-3 py-2.5 text-xs text-muted-foreground font-medium w-36">شرح ردیف</th>
                  <th className="text-end pe-4 py-2.5 text-xs text-muted-foreground font-medium w-36">بدهکار (ریال)</th>
                  <th className="text-end pe-4 py-2.5 text-xs text-muted-foreground font-medium w-36">بستانکار (ریال)</th>
                </tr>
              </thead>
              <tbody>
                {entry.lines.map((line) => {
                  const subsidiaryDisplay = (
                    <SubsidiaryDisplay
                      subsidiaries={line.subsidiaries}
                      costCenter={line.costCenter}
                      showCostCenterAsSubsidiary={settings.showCostCenterAsSubsidiary}
                    />
                  )
                  const hasSubsidiaries = line.subsidiaries.length > 0 || (settings.showCostCenterAsSubsidiary && line.costCenter !== null)
                  return (
                    <>
                      <tr key={line.id} className="border-b border-border hover:bg-muted/20">
                        <td className="ps-4 py-2.5 font-mono text-xs text-muted-foreground">{line.lineNumber}</td>
                        <td className="ps-3 py-2.5 font-mono text-xs text-foreground">{line.account.code}</td>
                        <td className="ps-3 py-2.5 text-sm text-foreground">{line.account.name}</td>
                        <td className="ps-3 py-2.5 text-xs text-muted-foreground">
                          {line.costCenter ? `${line.costCenter.code} — ${line.costCenter.name}` : '—'}
                        </td>
                        <td className="ps-3 py-2.5 text-xs text-muted-foreground line-clamp-1">
                          {line.description ?? '—'}
                        </td>
                        <td className="pe-4 py-2.5 font-mono text-sm tabular-nums text-end">
                          {line.debit !== '0' ? formatRial(line.debit) : '—'}
                        </td>
                        <td className="pe-4 py-2.5 font-mono text-sm tabular-nums text-end">
                          {line.credit !== '0' ? formatRial(line.credit) : '—'}
                        </td>
                      </tr>
                      {hasSubsidiaries && (
                        <tr className="border-b border-border last:border-0 bg-muted/10">
                          <td colSpan={7} className="ps-4 py-2.5">
                            {subsidiaryDisplay}
                          </td>
                        </tr>
                      )}
                    </>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border bg-muted/30">
                  <td colSpan={5} className="ps-4 py-2.5 text-xs font-semibold text-foreground">جمع</td>
                  <td className="pe-4 py-2.5 font-mono text-sm tabular-nums text-end font-semibold text-foreground">
                    {totalDebit}
                  </td>
                  <td className="pe-4 py-2.5 font-mono text-sm tabular-nums text-end font-semibold text-foreground">
                    {totalCredit}
                  </td>
                </tr>
                {!isBalanced && (
                  <tr>
                    <td colSpan={7} className="ps-4 py-2 text-xs text-destructive">
                      ⚠️ سند متوازن نیست
                    </td>
                  </tr>
                )}
              </tfoot>
            </table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>

        {/* موبایل */}
        <div className="lg:hidden divide-y divide-border">
          {entry.lines.map((line) => {
            const hasSubsidiaries = line.subsidiaries.length > 0 || (settings.showCostCenterAsSubsidiary && line.costCenter !== null)
            return (
              <div key={line.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted-foreground">#{line.lineNumber}</span>
                  <span className="font-mono text-xs text-foreground">{line.account.code}</span>
                </div>
                <p className="text-sm text-foreground">{line.account.name}</p>
                {line.costCenter && (
                  <p className="text-xs text-muted-foreground">{line.costCenter.name}</p>
                )}
                {line.description && (
                  <p className="text-xs text-muted-foreground">{line.description}</p>
                )}
                <div className="flex justify-between text-xs font-mono pt-1">
                  <span>بد: {line.debit !== '0' ? formatRial(line.debit) : '—'}</span>
                  <span>بس: {line.credit !== '0' ? formatRial(line.credit) : '—'}</span>
                </div>
                {hasSubsidiaries && (
                  <div className="pt-1 border-t border-border/50">
                    <SubsidiaryDisplay
                      subsidiaries={line.subsidiaries}
                      costCenter={line.costCenter}
                      showCostCenterAsSubsidiary={settings.showCostCenterAsSubsidiary}
                    />
                  </div>
                )}
              </div>
            )
          })}
          <div className="p-4 bg-muted/30 flex justify-between text-sm font-semibold font-mono">
            <span>جمع بدهکار: {totalDebit}</span>
            <span>جمع بستانکار: {totalCredit}</span>
          </div>
        </div>
      </Card>
    </div>
  )
}
