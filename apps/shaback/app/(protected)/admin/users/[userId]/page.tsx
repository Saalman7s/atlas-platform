'use client';

export const dynamic = 'force-dynamic';

import { Fragment } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/common/container';
import { UserDetailContent } from './content';

export default function AdminUserDetailPage() {
  const { t } = useTranslation();
  const { userId } = useParams<{ userId: string }>();

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('admin.userDetail.pageTitle')} />
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/users">{t('admin.userDetail.backToList')}</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <UserDetailContent userId={userId} />
      </Container>
    </Fragment>
  );
}
