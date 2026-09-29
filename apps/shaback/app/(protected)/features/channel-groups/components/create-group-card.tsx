'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoaderCircleIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export interface CreateGroupCardProps {
  isSubmitting: boolean;
  onCreate: (name: string) => void;
}

export function CreateGroupCard({ isSubmitting, onCreate }: CreateGroupCardProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');

  const handleSubmit = () => {
    if (!name.trim()) return;
    onCreate(name.trim());
    setName('');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('channelGroups.create.title')}</CardTitle>
        <CardDescription>{t('channelGroups.create.description')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('channelGroups.namePlaceholder')}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmit();
          }}
        />
        <Button onClick={handleSubmit} disabled={!name.trim() || isSubmitting}>
          {isSubmitting && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
          {t('channelGroups.create.submit')}
        </Button>
      </CardContent>
    </Card>
  );
}
