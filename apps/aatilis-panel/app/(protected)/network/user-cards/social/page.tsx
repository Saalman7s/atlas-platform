'use client';

import { Fragment } from 'react';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { useSettings } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Container } from '@atlas/ui';
import { NetworkSocialContent } from '@/app/(protected)/network/user-cards/social/content';

export default function NetworkSocialPage() {
  const { settings } = useSettings();

  return (
    <Fragment>
      {settings?.layout === 'main' && (
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarPageTitle />
              <ToolbarDescription>
                Central Hub for Personal Customization
              </ToolbarDescription>
            </ToolbarHeading>
            <ToolbarActions>
              <Button variant="outline">Upload CSV</Button>
              <Button variant="primary">Add User</Button>
            </ToolbarActions>
          </Toolbar>
        </Container>
      )}
      <Container>
        <NetworkSocialContent />
      </Container>
    </Fragment>
  );
}
