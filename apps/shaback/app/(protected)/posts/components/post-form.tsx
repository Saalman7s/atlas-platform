'use client';

import { LoaderCircleIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { usePostForm } from './use-post-form';
import { PostMediaUploader } from './post-media-uploader';
import { PostContentFields } from './post-content-fields';
import { PostChannelSelector } from './post-channel-selector';
import { PostPreviewPanel } from './post-preview-panel';
import { PostSchedulePicker } from './post-schedule-picker';
import { PostPublishActions } from './post-publish-actions';

export interface PostFormProps {
  variant: 'create' | 'edit';
  postId?: string;
  preSelectedChannelId?: string;
  preSelectedDate?: string;
}

export function PostForm({ variant, postId, preSelectedChannelId, preSelectedDate }: PostFormProps) {
  const { t } = useTranslation();
  const {
    form,
    activeWorkspaceId,
    loadingPost,
    post,
    channels,
    categories,
    mediaItems,
    channelOptions,
    setChannelOptions,
    mediaTypes,
    isLoading,
    error,
    publishMode,
    setPublishMode,
    submittingMode,
    scheduleDate,
    setScheduleDate,
    scheduleTime,
    setScheduleTime,
    mediaInputRef,
    uploadLimits,
    formatSize,
    authorAvatar,
    authorName,
    selectedChannelIds,
    selectedChannels,
    previewContent,
    firstImageUrl,
    canSubmit,
    hasPendingUploads,
    isPublished,
    cannotEditText,
    cannotEditMedia,
    handleToggleChannel,
    handleMediaFiles,
    handleRemoveMedia,
    handleSubmit,
    refetchPost,
    refetchCategories,
    router,
  } = usePostForm({ variant, postId, preSelectedChannelId, preSelectedDate });

  if (variant === 'edit' && loadingPost) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <LoaderCircleIcon className="size-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (variant === 'edit' && !post) {
    return (
      <Alert variant="destructive">
        <AlertIcon />
        <AlertTitle>{t('posts.notFound')}</AlertTitle>
      </Alert>
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={(e) => e.preventDefault()}
        className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5"
      >
        <div className="xl:col-span-2 flex flex-col gap-5 lg:gap-7.5">
          <PostMediaUploader
            mediaItems={mediaItems}
            mediaTypes={mediaTypes}
            uploadLimits={uploadLimits}
            formatSize={formatSize}
            cannotEditMedia={cannotEditMedia}
            mediaInputRef={mediaInputRef}
            onFilesSelected={handleMediaFiles}
            onRemoveMedia={handleRemoveMedia}
          />

          <PostContentFields
            form={form}
            categories={categories}
            isLoading={isLoading}
            cannotEditText={cannotEditText}
            activeWorkspaceId={activeWorkspaceId}
            onCategoriesChanged={refetchCategories}
            channels={channels}
            selectedChannelIds={selectedChannelIds}
          />

          <PostChannelSelector
            form={form}
            channels={channels}
            selectedChannelIds={selectedChannelIds}
            channelOptions={channelOptions}
            setChannelOptions={setChannelOptions}
            onToggleChannel={handleToggleChannel}
            post={post}
            isPublished={isPublished}
            isLoading={isLoading}
            canSubmit={canSubmit}
            hasMedia={mediaItems.length > 0}
            activeWorkspaceId={activeWorkspaceId}
            onChannelDeleted={refetchPost}
          />
        </div>

        <div className="flex flex-col gap-5 lg:gap-7.5">
          <PostPreviewPanel
            workspaceId={activeWorkspaceId}
            isCaption={mediaItems.length > 0}
            content={previewContent}
            imageUrl={firstImageUrl}
            creatorName={authorName}
            creatorAvatar={authorAvatar}
            channels={selectedChannels.map((ch) => ({
              id: ch.id,
              name: ch.channel_name || ch.channel_id,
              platform: ch.platform,
              logoUrl: ch.logo_url,
            }))}
          />

          <PostSchedulePicker
            publishMode={publishMode}
            onPublishModeChange={setPublishMode}
            scheduleDate={scheduleDate}
            onScheduleDateChange={setScheduleDate}
            scheduleTime={scheduleTime}
            onScheduleTimeChange={setScheduleTime}
            isLoading={isLoading}
            isPublished={isPublished}
          />

          <PostPublishActions
            variant={variant}
            publishMode={publishMode}
            isLoading={isLoading}
            hasPendingUploads={hasPendingUploads}
            submittingMode={submittingMode}
            isPublished={isPublished}
            error={error}
            onSubmitPublish={() =>
              form.handleSubmit((values) =>
                handleSubmit(values, publishMode === 'schedule' ? 'schedule' : 'publish'),
              )()
            }
            onSubmitDraft={() => form.handleSubmit((values) => handleSubmit(values, 'draft'))()}
            onCancel={() => (variant === 'create' ? router.push('/posts/all') : router.back())}
          />
        </div>
      </form>
    </Form>
  );
}
