'use client';

import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import type { User } from '@/types';

interface IAboutProps {
  user?: User | null;
}

const About = ({ user }: IAboutProps) => {
  const { t } = useTranslation();

  const rows = [
    { label: t('account.profile.about.phone'), value: user?.phone ?? '—' },
    { label: t('account.profile.about.email'), value: user?.email ?? '—' },
    {
      label: t('account.profile.about.name'),
      value: user?.full_name || [user?.first_name, user?.last_name].filter(Boolean).join(' ') || '—',
    },
  ];

  return (
    <Card>
      <CardHeader className="ps-8">
        <CardTitle>{t('account.profile.about.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={i} className="border-0">
                <TableCell className="text-sm text-secondary-foreground py-2">{row.label}</TableCell>
                <TableCell className="text-sm text-mono py-2 break-all">{row.value}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export { About };
