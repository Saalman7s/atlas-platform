'use client';

import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Container } from '@/components/common/container';
import { CalendarContent } from './content';

export const dynamic = 'force-dynamic';

export default function CalendarPage() {
  const { t } = useTranslation();
  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('sidebar.calendar')} />
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <CalendarContent />
      </Container>
    </Fragment>
  );
}
