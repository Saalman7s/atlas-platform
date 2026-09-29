'use client';

import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CheckCircle, XCircle } from 'lucide-react';
import { formatDateTime } from '@/lib/helpers';
import { getAuthMethodLabels } from './types';
import type { UserLog } from './types';

export interface UserActivityTabProps {
  logs: UserLog[];
}

export function UserActivityTab({ logs }: UserActivityTabProps) {
  const { t } = useTranslation();
  const authMethodLabels = getAuthMethodLabels(t);
  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.userDetail.activityTab.method')}</TableHead>
              <TableHead>{t('admin.dashboard.table.status')}</TableHead>
              <TableHead>{t('admin.userDetail.activityTab.ipAddress')}</TableHead>
              <TableHead>{t('admin.userDetail.activityTab.date')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center text-muted-foreground py-8"
                >
                  {t('admin.userDetail.activityTab.noLogs')}
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-sm">
                    {authMethodLabels[log.auth_method] || log.auth_method}
                  </TableCell>
                  <TableCell>
                    {log.success ? (
                      <span className="flex items-center gap-1 text-emerald-600 text-sm">
                        <CheckCircle className="size-3.5" />
                        {t('admin.userDetail.activityTab.success')}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-destructive text-sm">
                        <XCircle className="size-3.5" />
                        {log.failure_reason || t('admin.userDetail.activityTab.failure')}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm font-mono text-muted-foreground">
                    {log.ip_address || '—'}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(log.created_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
