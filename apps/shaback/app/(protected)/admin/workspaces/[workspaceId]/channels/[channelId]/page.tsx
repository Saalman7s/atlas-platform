'use client';

import { use } from 'react';
import { ChannelDetailContent } from './content';

interface PageProps {
  params: Promise<{ workspaceId: string; channelId: string }>;
}

export default function ChannelDetailPage({ params }: PageProps) {
  const { workspaceId, channelId } = use(params);
  return <ChannelDetailContent workspaceId={workspaceId} channelId={channelId} />;
}
