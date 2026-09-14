'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { toJalaliDateTime } from '@atlas/persian-date'
import { Badge, Button, Card, CardContent, EmptyState, KeenIcon, Skeleton } from '@atlas/ui'
import { Container, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import type { RosterListType } from '@/lib/personnel/roster-import/types'

interface HistoryItem {
  id: string
  listType: RosterListType
  listDate: string
  fileName: string
  sheetName: string
  totalRows: number
  createdCount: number
  updatedCount: number
  removedCount: number
  unmatchedCount: number
  errorCount: number
  importedByName: string | null
  createdAt: string
}

interface HistoryResponse {
  items: HistoryItem[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export function RosterImportHistory() {
  const { t, i18n } = useTranslation()
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['roster-import-history', page],
    queryFn: async (): Promise<HistoryResponse> => {
      const res = await fetch(`/api/personnel/roster-import?page=${page}&limit=20`)
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error ?? t('common.messages.error'))
      return json.data
    },
  })

  const items = data?.items ?? []
  const pag = data?.pagination

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{t('rosterImport.history.title')}</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/personnel/roster-import">
              <Button variant="primary" size="sm" data-testid="history-new-import">
                <KeenIcon icon="file-up" className="me-1.5" />
                {t('rosterImport.openButton')}
              </Button>
            </Link>
            <Link href="/dashboard/personnel">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                {t('common.buttons.back')}
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-5 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : items.length === 0 ? (
              <EmptyState title={t('rosterImport.history.empty')} illustration="11" />
            ) : (
              <div className="overflow-x-auto">
                <Table data-testid="roster-history-table">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('rosterImport.history.createdAt')}</TableHead>
                      <TableHead>{t('rosterImport.history.listType')}</TableHead>
                      <TableHead>{t('rosterImport.history.listDate')}</TableHead>
                      <TableHead>{t('rosterImport.history.file')}</TableHead>
                      <TableHead>{t('rosterImport.history.importedBy')}</TableHead>
                      <TableHead>{t('rosterImport.history.counts')}</TableHead>
                      <TableHead>{t('rosterImport.history.report')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={item.id} data-testid="roster-history-row" data-list-type={item.listType}>
                        <TableCell className="whitespace-nowrap text-xs">{toJalaliDateTime(item.createdAt)}</TableCell>
                        <TableCell>
                          <Badge variant="primary" appearance="light" size="sm">{t(`rosterImport.listTypes.${item.listType}`)}</Badge>
                        </TableCell>
                        <TableCell dir="ltr" className="font-mono text-xs">{item.listDate}</TableCell>
                        <TableCell className="text-xs">
                          <div>{item.fileName}</div>
                          <div className="text-muted-foreground">«{item.sheetName.trim()}»</div>
                        </TableCell>
                        <TableCell className="text-xs">{item.importedByName ?? '—'}</TableCell>
                        <TableCell className="whitespace-nowrap font-mono text-xs" data-testid="roster-history-counts">
                          {item.createdCount} / {item.updatedCount} /{' '}
                          <span className={item.removedCount > 0 ? 'text-destructive' : undefined}>{item.removedCount}</span> /{' '}
                          {item.unmatchedCount} /{' '}
                          <span className={item.errorCount > 0 ? 'text-destructive' : undefined}>{item.errorCount}</span>
                        </TableCell>
                        <TableCell>
                          <a href={`/api/personnel/roster-import/${item.id}/report?lang=${i18n.language}`} data-testid="roster-history-report">
                            <Button variant="outline" size="sm">
                              <KeenIcon icon="file-down" className="me-1.5" />
                              {t('common.buttons.download')}
                            </Button>
                          </a>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {pag && pag.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-5">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t('common.buttons.previous')}</Button>
            <span className="text-sm text-muted-foreground">{pag.page} / {pag.totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= pag.totalPages} onClick={() => setPage((p) => p + 1)}>{t('common.buttons.next')}</Button>
          </div>
        )}
      </Container>
    </>
  )
}
