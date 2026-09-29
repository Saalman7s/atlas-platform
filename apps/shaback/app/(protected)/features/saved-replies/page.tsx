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
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

type SavedReply = {
  id: string;
  title: string;
  body: string;
};

export default function FeatureSavedRepliesPage() {
  const { t } = useTranslation();
  const [items, setItems] = useState<SavedReply[]>([
    { id: '1', title: t('features.savedReplies.defaultTitle'), body: t('features.savedReplies.defaultBody') },
  ]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const canAdd = useMemo(() => title.trim() && body.trim(), [title, body]);

  const addItem = () => {
    if (!canAdd) return;
    setItems((prev) => [
      { id: crypto.randomUUID(), title: title.trim(), body: body.trim() },
      ...prev,
    ]);
    setTitle('');
    setBody('');
  };

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('features.savedReplies.pageTitle')} />
            <ToolbarDescription>{t('features.savedReplies.pageDescription')}</ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <Card>
          <CardHeader>
            <CardTitle>{t('features.savedReplies.cardTitle')}</CardTitle>
            <CardDescription>{t('features.savedReplies.cardDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('features.savedReplies.titlePlaceholder')} />
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('features.savedReplies.bodyPlaceholder')} rows={4} />
            <Button onClick={addItem} disabled={!canAdd}>
              {t('features.savedReplies.saveButton')}
            </Button>

            <div className="space-y-2">
              {items.map((item) => (
                <div key={item.id} className="rounded border p-3 text-sm">
                  <p className="font-medium">{item.title}</p>
                  <p className="mt-1 text-muted-foreground">{item.body}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Container>
    </Fragment>
  );
}
