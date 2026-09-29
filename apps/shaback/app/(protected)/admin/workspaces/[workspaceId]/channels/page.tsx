'use client';

import { use } from 'react';
import { ChannelsContent } from './content';

interface PageProps {
  params: Promise<{ workspaceId: string }>;
}

export default function ChannelsPage({ params }: PageProps) {
  const { workspaceId } = use(params);
  return <ChannelsContent workspaceId={workspaceId} />;
}
