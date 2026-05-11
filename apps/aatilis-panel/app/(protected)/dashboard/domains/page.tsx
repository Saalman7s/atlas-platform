'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { useDomains } from '@/hooks/useAPI';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
} from '@/layouts/main/components/toolbar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Plus, Globe } from 'lucide-react';

function toJalali(date: string | Date | null | undefined): string {
  if (!date) return '—';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(date));
  } catch {
    return String(date);
  }
}

const STATUS_VARIANT: Record<
  string,
  'success' | 'secondary' | 'destructive' | 'outline'
> = {
  ACTIVE: 'success',
  PENDING: 'secondary',
  PAYMENT_PENDING: 'secondary',
  REGISTERING: 'secondary',
  EXPIRED: 'destructive',
  FAILED: 'destructive',
};

export default function DomainsPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useDomains();

  const domains: Array<{
    id: string;
    domain: string;
    status: string;
    expiresAt: string | null;
    autoRenew: boolean;
  }> = data?.domains ?? [];

  const statusLabel = (s: string) =>
    (t(`pages.domains.status.${s}` as any) as string) || s;

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading
            title={t('pages.domains.title')}
            description={t('pages.domains.description')}
          />
          <ToolbarActions>
            <Button asChild>
              <Link href="/dashboard/domains/new" className="gap-2 flex items-center">
                <Plus className="w-4 h-4" />
                {t('pages.domains.register')}
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        {isLoading ? (
          <Card>
            <CardContent className="pt-6 space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </CardContent>
          </Card>
        ) : domains.length === 0 ? (
          <Card>
            <CardContent className="pt-16 pb-16 flex flex-col items-center gap-4 text-center">
              <Globe className="w-14 h-14 text-muted-foreground/50" />
              <p className="text-lg font-medium text-muted-foreground">
                {t('pages.domains.noDomains')}
              </p>
              <Button asChild>
                <Link href="/dashboard/domains/new" className="gap-2 flex items-center">
                  <Plus className="w-4 h-4" />
                  {t('pages.domains.noDomainsCta')}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('pages.domains.domainName')}</TableHead>
                  <TableHead>{t('common.labels.status')}</TableHead>
                  <TableHead>{t('pages.domains.expiryDate')}</TableHead>
                  <TableHead>{t('pages.domains.autoRenew')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {domains.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium" dir="ltr">
                      {d.domain}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[d.status] ?? 'outline'}>
                        {statusLabel(d.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>{toJalali(d.expiresAt)}</TableCell>
                    <TableCell>
                      {d.autoRenew
                        ? t('common.labels.yes')
                        : t('common.labels.no')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </Container>
    </Fragment>
  );
}
