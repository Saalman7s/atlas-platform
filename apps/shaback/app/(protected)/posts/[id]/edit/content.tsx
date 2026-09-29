'use client';

import { PostForm } from '../../components';

interface EditPostContentProps {
  postId: string;
}

export function EditPostContent({ postId }: EditPostContentProps) {
  return <PostForm variant="edit" postId={postId} />;
}
