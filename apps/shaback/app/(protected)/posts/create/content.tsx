'use client';

import { PostForm } from '../components';

interface CreatePostContentProps {
  preSelectedChannelId?: string;
  preSelectedDate?: string;
}

export function CreatePostContent({ preSelectedChannelId, preSelectedDate }: CreatePostContentProps = {}) {
  return (
    <PostForm
      variant="create"
      preSelectedChannelId={preSelectedChannelId}
      preSelectedDate={preSelectedDate}
    />
  );
}
