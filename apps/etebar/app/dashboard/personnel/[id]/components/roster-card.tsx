'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { AttendanceBadge, RosterBadge } from '../../_components/roster-badges'
import type { AttendanceStatus, RosterListType, RosterStatus } from '@/lib/personnel/roster-import/types'

interface Props {
  personnel: {
    rosterStatus: RosterStatus
    rosterListType: RosterListType | null
    rosterListDate: string | null
    attendanceStatus: AttendanceStatus
    attendanceListDate: string | null
    contractorName: string | null
    contractorContractNo: string | null
  }
}

/** badge «لیست» و «حضور» پرسنل (سند IDENTITY_VERIFICATION.md §۷.۱ «نمایش») */
export function RosterCard({ personnel }: Props) {
  const { t } = useTranslation()
  return (
    <Card data-testid="personnel-roster-card">
      <CardHeader>
        <CardTitle>{t('personnel.roster.cardTitle')}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            <TableRow>
              <TableCell className="text-muted-foreground">{t('personnel.roster.label')}</TableCell>
              <TableCell className="text-end">
                <RosterBadge rosterStatus={personnel.rosterStatus} rosterListType={personnel.rosterListType} size="md" />
              </TableCell>
            </TableRow>
            {personnel.rosterListDate && (
              <TableRow>
                <TableCell className="text-muted-foreground">{t('personnel.roster.listDate')}</TableCell>
                <TableCell className="text-end" dir="ltr" data-testid="personnel-roster-list-date">{personnel.rosterListDate}</TableCell>
              </TableRow>
            )}
            {personnel.contractorName && (
              <TableRow>
                <TableCell className="text-muted-foreground">{t('rosterImport.fields.contractorName')}</TableCell>
                <TableCell className="text-end">
                  {personnel.contractorName}
                  {personnel.contractorContractNo && <span className="text-muted-foreground"> ({personnel.contractorContractNo})</span>}
                </TableCell>
              </TableRow>
            )}
            <TableRow>
              <TableCell className="text-muted-foreground">{t('personnel.attendance.label')}</TableCell>
              <TableCell className="text-end">
                <AttendanceBadge attendanceStatus={personnel.attendanceStatus} size="md" />
              </TableCell>
            </TableRow>
            {personnel.attendanceListDate && (
              <TableRow>
                <TableCell className="text-muted-foreground">{t('personnel.attendance.listDate')}</TableCell>
                <TableCell className="text-end" dir="ltr">{personnel.attendanceListDate}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
