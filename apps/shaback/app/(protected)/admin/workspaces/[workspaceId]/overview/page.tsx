'use client';

import { use } from 'react';
import { OverviewContent } from './content';

interface PageProps {
  params: Promise<{ workspaceId: string }>;
}

export default function OverviewPage({ params }: PageProps) {
  const { workspaceId } = use(params);
  return <OverviewContent workspaceId={workspaceId} />;
}
