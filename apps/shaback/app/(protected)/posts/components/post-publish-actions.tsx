'use client';

import { RiErrorWarningFill } from '@remixicon/react';
import { CalendarClock, CheckCircle2, Info, LoaderCircleIcon, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface PostPublishActionsProps {
  variant: 'create' | 'edit';
  publishMode: 'now' | 'schedule';
  isLoading: boolean;
  hasPendingUploads: boolean;
  submittingMode: 'draft' | 'publish' | 'schedule' | null;
  isPublished: boolean;
  error: string | null;
  onSubmitPublish: () => void;
  onSubmitDraft: () => void;
  onCancel: () => void;
}

export function PostPublishActions({
  variant,
  publishMode,
  isLoading,
  hasPendingUploads,
  submittingMode,
  isPublished,
  error,
  onSubmitPublish,
  onSubmitDraft,
  onCancel,
}: PostPublishActionsProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('posts.publishActions.title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isPublished && (
          <Alert>
            <Info className="size-4" />
            <AlertTitle>{t('posts.publishActions.alreadyPublishedTitle')}</AlertTitle>
            <AlertDescription>
              {t('posts.publishActions.alreadyPublishedDescription')}
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertIcon>
              <RiErrorWarningFill />
            </AlertIcon>
            <AlertTitle>{error}</AlertTitle>
          </Alert>
        )}

        <Button
          type="button"
          className="w-full"
          onClick={onSubmitPublish}
          disabled={isLoading || hasPendingUploads}
        >
          {isLoading && submittingMode !== 'draft' ? (
            <LoaderCircleIcon className="size-4 animate-spin" />
          ) : publishMode === 'schedule' ? (
            <CalendarClock className="size-4" />
          ) : (
            <Send className="size-4" />
          )}
          {publishMode === 'schedule'
            ? t('posts.publishActions.submitSchedule')
            : t('posts.publishActions.submitPublish')}
        </Button>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={onSubmitDraft}
          disabled={isLoading || hasPendingUploads}
        >
          {isLoading && submittingMode === 'draft' ? (
            <LoaderCircleIcon className="size-4 animate-spin" />
          ) : (
            <CheckCircle2 className="size-4" />
          )}
          {variant === 'create'
            ? t('posts.publishActions.saveDraft')
            : t('posts.publishActions.saveChanges')}
        </Button>

        <Button
          type="button"
          variant="ghost"
          className="w-full text-muted-foreground"
          disabled={isLoading}
          onClick={onCancel}
        >
          {t('common.buttons.cancel')}
        </Button>
      </CardContent>
    </Card>
  );
}
