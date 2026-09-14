'use client'

import { Badge, Button, KeenIcon } from '@atlas/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { buildReportCsv, type ReportCsvLabels } from '@/lib/personnel/roster-import/report'
import type { RosterReportEntry, RosterReportKind, RosterReportSeverity } from '@/lib/personnel/roster-import/types'

const SEVERITY_VARIANT: Record<RosterReportSeverity, 'destructive' | 'warning' | 'secondary'> = {
  error: 'destructive',
  warning: 'warning',
  info: 'secondary',
}

const MAX_VISIBLE_ROWS = 200

export function useReportLabels(): ReportCsvLabels {
  const { t } = useTranslation()
  return {
    kind: (kind: RosterReportKind) => t(`rosterImport.report.kinds.${kind}`),
    severity: (severity: RosterReportSeverity) => t(`rosterImport.report.severity.${severity}`),
    headers: {
      sheetName: t('rosterImport.report.headers.sheetName'),
      row: t('rosterImport.report.headers.row'),
      severity: t('rosterImport.report.headers.severity'),
      kind: t('rosterImport.report.headers.kind'),
      personnelCode: t('rosterImport.report.headers.personnelCode'),
      nationalCode: t('rosterImport.report.headers.nationalCode'),
      name: t('rosterImport.report.headers.name'),
      value: t('rosterImport.report.headers.value'),
    },
  }
}

/** دانلود گزارش ردیف‌ها به CSV در مرورگر (همان `buildReportCsv` که route تاریخچه استفاده می‌کند) */
export function DownloadReportButton({ entries, fileName, testId }: { entries: RosterReportEntry[]; fileName: string; testId: string }) {
  const { t } = useTranslation()
  const labels = useReportLabels()
  function download() {
    const blob = new Blob([buildReportCsv(entries, labels)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <Button variant="outline" size="sm" onClick={download} disabled={entries.length === 0} data-testid={testId}>
      <KeenIcon icon="file-down" className="me-1.5" />
      {t('rosterImport.preview.downloadReport')}
    </Button>
  )
}

export function ReportTable({ entries, testId }: { entries: RosterReportEntry[]; testId: string }) {
  const { t } = useTranslation()
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground py-3" data-testid={`${testId}-empty`}>{t('rosterImport.preview.noProblems')}</p>
  }
  const visible = entries.slice(0, MAX_VISIBLE_ROWS)
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-lg border border-border max-h-96">
        <Table data-testid={testId}>
          <TableHeader>
            <TableRow>
              <TableHead>{t('rosterImport.report.headers.row')}</TableHead>
              <TableHead>{t('rosterImport.report.headers.kind')}</TableHead>
              <TableHead>{t('rosterImport.report.headers.personnelCode')}</TableHead>
              <TableHead>{t('rosterImport.report.headers.nationalCode')}</TableHead>
              <TableHead>{t('rosterImport.report.headers.name')}</TableHead>
              <TableHead>{t('rosterImport.report.headers.value')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((e, i) => (
              <TableRow key={`${e.kind}-${e.row}-${i}`} data-testid="report-row" data-kind={e.kind}>
                <TableCell className="font-mono text-xs">{e.row ?? '—'}</TableCell>
                <TableCell>
                  <Badge variant={SEVERITY_VARIANT[e.severity]} appearance="light" size="sm">
                    {t(`rosterImport.report.kinds.${e.kind}`)}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs" dir="ltr">{e.personnelCode ?? '—'}</TableCell>
                <TableCell className="font-mono text-xs" dir="ltr">{e.nationalCode ?? '—'}</TableCell>
                <TableCell>{e.name ?? '—'}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{e.value ?? ''}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {entries.length > MAX_VISIBLE_ROWS && (
        <p className="text-xs text-muted-foreground">{t('rosterImport.preview.moreRows', { count: entries.length - MAX_VISIBLE_ROWS })}</p>
      )}
    </div>
  )
}
