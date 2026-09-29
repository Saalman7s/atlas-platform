'use client';

import { use } from 'react';
import { TeamDetailContent } from './content';

interface PageProps {
  params: Promise<{ workspaceId: string; teamId: string }>;
}

export default function TeamDetailPage({ params }: PageProps) {
  const { workspaceId, teamId } = use(params);
  return <TeamDetailContent workspaceId={workspaceId} teamId={teamId} />;
}
