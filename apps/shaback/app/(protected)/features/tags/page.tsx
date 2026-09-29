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
import { Badge } from '@/components/ui/badge';

export default function FeatureTagsPage() {
  const { t } = useTranslation();
  const [tags, setTags] = useState<string[]>([t('features.tags.defaultTag1'), t('features.tags.defaultTag2')]);
  const [value, setValue] = useState('');

  const normalized = useMemo(() => value.trim(), [value]);

  const addTag = () => {
    if (!normalized) return;
    if (tags.includes(normalized)) return;
    setTags((prev) => [normalized, ...prev]);
    setValue('');
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((item) => item !== tag));
  };

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('features.tags.pageTitle')} />
            <ToolbarDescription>{t('features.tags.pageDescription')}</ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <Card>
          <CardHeader>
            <CardTitle>{t('features.tags.cardTitle')}</CardTitle>
            <CardDescription>{t('features.tags.cardDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={t('features.tags.inputPlaceholder')}
              />
              <Button onClick={addTag} disabled={!normalized}>
                {t('features.tags.addButton')}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-2">
                  {tag}
                  <button type="button" onClick={() => removeTag(tag)} className="text-xs">
                    {t('features.tags.deleteButton')}
                  </button>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </Container>
    </Fragment>
  );
}
