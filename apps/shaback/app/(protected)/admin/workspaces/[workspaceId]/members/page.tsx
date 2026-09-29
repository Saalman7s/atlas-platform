'use client';

import { use } from 'react';
import { MembersContent } from './content';

interface PageProps {
  params: Promise<{ workspaceId: string }>;
}

export default function MembersPage({ params }: PageProps) {
  const { workspaceId } = use(params);
  return <MembersContent workspaceId={workspaceId} />;
}
