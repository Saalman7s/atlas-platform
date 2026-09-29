'use client';

import { use } from 'react';
import { PostsContent } from './content';

interface PageProps {
  params: Promise<{ workspaceId: string }>;
}

export default function PostsPage({ params }: PageProps) {
  const { workspaceId } = use(params);
  return <PostsContent workspaceId={workspaceId} />;
}
