'use client';

import { Fragment } from 'react';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { useSettings } from '@/providers/settings-provider';
import { Container } from '@/components/common/container';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageNavbar } from '@/app/(protected)/account/page-navbar';

interface SettingsPlaceholderProps {
  title: string;
  description: string;
}

export function SettingsPlaceholder({ title, description }: SettingsPlaceholderProps) {
  const { settings } = useSettings();

  return (
    <Fragment>
      <PageNavbar />
      {settings?.layout === 'main' && (
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarPageTitle text={title} />
              <ToolbarDescription>{description}</ToolbarDescription>
            </ToolbarHeading>
          </Toolbar>
        </Container>
      )}

      <Container>
        <Card>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            این صفحه در حال تکمیل است و به سرویس‌های بک‌اند متصل خواهد شد.
          </CardContent>
        </Card>
      </Container>
    </Fragment>
  );
}
