'use client';

import { use } from 'react';
import { PostDetailContent } from './content';

interface PageProps {
  params: Promise<{ workspaceId: string; postId: string }>;
}

export default function PostDetailPage({ params }: PageProps) {
  const { workspaceId, postId } = use(params);
  return <PostDetailContent workspaceId={workspaceId} postId={postId} />;
}
