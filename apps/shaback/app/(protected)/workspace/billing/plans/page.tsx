'use client';

export const dynamic = 'force-dynamic';

import { Fragment } from 'react';
import Link from 'next/link';
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
} from '@/app/components/layouts/main/components/toolbar';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/common/container';
import { AccountPlansContent } from '@/app/(protected)/workspace/billing/plans/content';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';

export default function AccountPlansPage() {

  return (
    <Fragment>
      <WorkspacePageNavbar />
      <Container>
        <AccountPlansContent />
      </Container>
    </Fragment>
  );
}
