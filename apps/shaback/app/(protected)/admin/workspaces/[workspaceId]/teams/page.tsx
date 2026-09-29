'use client';

import { use } from 'react';
import { TeamsContent } from './content';

interface PageProps {
  params: Promise<{ workspaceId: string }>;
}

export default function TeamsPage({ params }: PageProps) {
  const { workspaceId } = use(params);
  return <TeamsContent workspaceId={workspaceId} />;
}
