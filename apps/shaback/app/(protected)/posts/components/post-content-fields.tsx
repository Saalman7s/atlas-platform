'use client';

import { useState } from 'react';
import { Lock, Link2, Settings2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RichTextEditor } from '@/components/common/rich-text-editor';
import type { UseFormReturn } from 'react-hook-form';
import type { Channel } from '@/types';
import { addHashtagToValue, type CategoryOption } from './post-form-shared';
import { ManageCategoriesDialog } from './manage-categories-dialog';
import { HashtagSuggestions } from './hashtag-suggestions';

export interface PostContentFieldsProps {
  form: UseFormReturn<any>;
  categories: CategoryOption[];
  isLoading: boolean;
  cannotEditText?: boolean;
  activeWorkspaceId?: string | null;
  onCategoriesChanged: () => void;
  channels: Channel[];
  selectedChannelIds: string[];
}

export function PostContentFields({
  form,
  categories,
  isLoading,
  cannotEditText,
  activeWorkspaceId,
  onCategoriesChanged,
  channels,
  selectedChannelIds,
}: PostContentFieldsProps) {
  const { t } = useTranslation();
  const [manageOpen, setManageOpen] = useState(false);
  const selectedCategoryId = form.watch('categoryId');
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('posts.contentFields.title')}</CardTitle>
        <CardDescription>{t('posts.contentFields.description')}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('posts.contentFields.titleLabel')}</FormLabel>
              <FormControl>
                <Input
                  placeholder={t('posts.contentFields.titlePlaceholder')}
                  disabled={isLoading || Boolean(cannotEditText)}
                  {...field}
                />
              </FormControl>
              {cannotEditText && (
                <FormDescription className="flex items-center gap-2">
                  <Lock className="size-4" />
                  {t('posts.contentFields.textLockedHint')}
                </FormDescription>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('posts.contentFields.contentLabel')}</FormLabel>
              <FormControl>
                <RichTextEditor
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isLoading || Boolean(cannotEditText)}
                />
              </FormControl>
              {cannotEditText && (
                <FormDescription className="flex items-center gap-2">
                  <Lock className="size-4" />
                  {t('posts.contentFields.textLockedHint')}
                </FormDescription>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>{t('posts.contentFields.categoryLabel')}</FormLabel>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0 text-xs text-muted-foreground"
                    onClick={() => setManageOpen(true)}
                  >
                    <Settings2 className="size-3.5" />
                    {t('posts.contentFields.manageCategories')}
                  </Button>
                </div>
                <FormControl>
                  <Select value={field.value || 'none'} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('posts.contentFields.categoryPlaceholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('posts.contentFields.noCategory')}</SelectItem>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          <span className="flex items-center gap-1.5">
                            {category.name}
                            {category.chain_replies && <Link2 className="size-3.5" />}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="hashtags"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('posts.contentFields.hashtagsLabel')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('posts.contentFields.hashtagsPlaceholder')} disabled={isLoading} {...field} />
                </FormControl>
                <FormDescription>{t('posts.contentFields.hashtagsHint')}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        {activeWorkspaceId && (
          <HashtagSuggestions
            activeWorkspaceId={activeWorkspaceId}
            channels={channels}
            selectedChannelIds={selectedChannelIds}
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onAdd={(tag) =>
              form.setValue('hashtags', addHashtagToValue(form.getValues('hashtags'), tag), {
                shouldDirty: true,
              })
            }
          />
        )}
      </CardContent>
      {activeWorkspaceId && (
        <ManageCategoriesDialog
          open={manageOpen}
          onOpenChange={setManageOpen}
          workspaceId={activeWorkspaceId}
          onCategoriesChanged={onCategoriesChanged}
        />
      )}
    </Card>
  );
}
