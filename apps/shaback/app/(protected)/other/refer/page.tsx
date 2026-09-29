'use client';

import { Fragment, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function OtherReferPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [invites, setInvites] = useState<string[]>([]);
  const link = useMemo(() => 'https://shaback.app/invite/demo-account', []);

  const addInvite = () => {
    const normalized = email.trim();
    if (!normalized) return;
    setInvites((prev) => [normalized, ...prev]);
    setEmail('');
  };

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('other.refer.pageTitle')} />
            <ToolbarDescription>{t('other.refer.pageDescription')}</ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{t('other.refer.linkCardTitle')}</CardTitle>
              <CardDescription>{t('other.refer.linkCardDescription')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input value={link} disabled />
              <Button
                variant="outline"
                onClick={() => navigator.clipboard.writeText(link)}
              >
                {t('other.refer.copyLinkButton')}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('other.refer.emailCardTitle')}</CardTitle>
              <CardDescription>{t('other.refer.emailCardDescription')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@domain.com"
              />
              <Button onClick={addInvite} disabled={!email.trim()}>
                {t('other.refer.sendButton')}
              </Button>
              <div className="space-y-2 text-sm">
                {invites.map((item) => (
                  <div key={item} className="rounded border p-2">
                    {item}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>
    </Fragment>
  );
}
