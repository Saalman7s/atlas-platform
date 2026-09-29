'use client';

import { Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { JalaliDatePicker } from '@/components/common/jalali-date-picker';
import { ClockTimePicker } from '@/components/common/clock-time-picker';

export interface PostSchedulePickerProps {
  publishMode: 'now' | 'schedule';
  onPublishModeChange: (mode: 'now' | 'schedule') => void;
  scheduleDate: string;
  onScheduleDateChange: (value: string) => void;
  scheduleTime: string;
  onScheduleTimeChange: (value: string) => void;
  isLoading: boolean;
  isPublished: boolean;
}

export function PostSchedulePicker({
  publishMode,
  onPublishModeChange,
  scheduleDate,
  onScheduleDateChange,
  scheduleTime,
  onScheduleTimeChange,
  isLoading,
  isPublished,
}: PostSchedulePickerProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('posts.schedulePicker.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs
          value={publishMode}
          onValueChange={(value) => onPublishModeChange(value as 'now' | 'schedule')}
        >
          <TabsList variant="line" className="mb-4">
            <TabsTrigger value="now" disabled={isLoading || isPublished}>
              {t('posts.schedulePicker.now')}
            </TabsTrigger>
            <TabsTrigger value="schedule" disabled={isLoading || isPublished}>
              {t('posts.schedulePicker.schedule')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="now">
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
              <Clock className="size-4 shrink-0" />
              {t('posts.schedulePicker.publishImmediately')}
            </div>
          </TabsContent>
          <TabsContent value="schedule" className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t('posts.schedulePicker.publishDate')}</Label>
              <JalaliDatePicker
                value={scheduleDate}
                onChange={onScheduleDateChange}
                disabled={isLoading}
                placeholder={t('posts.schedulePicker.publishDate')}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t('posts.schedulePicker.publishTime')}</Label>
              <ClockTimePicker
                value={scheduleTime}
                onChange={onScheduleTimeChange}
                disabled={isLoading}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {t('posts.schedulePicker.timezoneHint')}
            </p>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
